import { CfnOutput, Duration, Fn, RemovalPolicy, Stack, StackProps } from "aws-cdk-lib";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as ecs from "aws-cdk-lib/aws-ecs";
import * as elbv2 from "aws-cdk-lib/aws-elasticloadbalancingv2";
import * as iam from "aws-cdk-lib/aws-iam";
import * as logs from "aws-cdk-lib/aws-logs";
import * as ssm from "aws-cdk-lib/aws-ssm";
import { Construct } from "constructs";

const PREFIX = "getboost";
const STAGE = "prod"; // Singleton uses prod stage

export interface OpenFgaStackProps extends StackProps {}

export class OpenFgaStack extends Stack {
  constructor(scope: Construct, id: string, props?: OpenFgaStackProps) {
    super(scope, id, props);

    const certificateArn =
      "arn:aws:acm:us-east-1:643067045673:certificate/dc1f5de5-689e-49e3-b7db-ab5f0f6148c3";

    const pgPasswordParam = ssm.StringParameter.fromStringParameterName(
      this,
      "PgPasswordParam",
      `/${PREFIX}/${STAGE}/database/pg-password`
    );

    const jwtSecretParam = ssm.StringParameter.fromStringParameterName(
      this,
      "JwtSecretParam",
      `/${PREFIX}/${STAGE}/web/jwt-secret`
    );

    // ───────────────────────────────────────────────────────────────────────────
    // Shared VPC + Security Groups
    // ───────────────────────────────────────────────────────────────────────────
    const vpc = ec2.Vpc.fromLookup(this, "SharedVpc", { vpcName: "AppVpc" });

    // Security group for OpenFGA service
    const openfgaSg = new ec2.SecurityGroup(this, "OpenFgaSg", {
      vpc,
      allowAllOutbound: true,
      description: "OpenFGA SG",
    });

    // Import database security group and allow OpenFGA to connect
    const dbSg = ec2.SecurityGroup.fromSecurityGroupId(
      this,
      "DbSgImported",
      Fn.importValue("DbSgId")
    );
    dbSg.addIngressRule(openfgaSg, ec2.Port.tcp(5432), "OpenFGA to Postgres");

    // Security group for ALB
    const albSg = new ec2.SecurityGroup(this, "OpenFgaAlbSg", {
      vpc,
      allowAllOutbound: true,
      description: "OpenFGA ALB SG",
    });
    // Only allow HTTPS - HTTP will redirect to HTTPS
    albSg.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.tcp(443), "Allow HTTPS from internet");
    // Allow HTTP only for redirect to HTTPS
    albSg.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.tcp(80), "Allow HTTP for redirect");

    // Allow ALB to reach OpenFGA containers
    openfgaSg.addIngressRule(albSg, ec2.Port.tcp(8080), "Allow ALB access to OpenFGA");

    // ───────────────────────────────────────────────────────────────────────────
    // ECS Cluster
    // ───────────────────────────────────────────────────────────────────────────
    const cluster = new ecs.Cluster(this, "OpenFgaCluster", {
      clusterName: `${PREFIX}-openfga`,
      vpc,
    });

    // ───────────────────────────────────────────────────────────────────────────
    // CloudWatch Logs
    // ───────────────────────────────────────────────────────────────────────────
    const logGroup = new logs.LogGroup(this, "OpenFgaLogGroup", {
      logGroupName: `/ecs/openfga`,
      retention: logs.RetentionDays.FIVE_DAYS,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const logDriver = new ecs.AwsLogDriver({
      logGroup,
      streamPrefix: "openfga",
    });

    // ───────────────────────────────────────────────────────────────────────────
    // Task Definition
    // ───────────────────────────────────────────────────────────────────────────
    const taskDefinition = new ecs.FargateTaskDefinition(this, "OpenFgaTask", {
      memoryLimitMiB: 512, // Small instance
      cpu: 256, // 0.25 vCPU
    });

    const migrate = taskDefinition.addContainer("OpenFgaMigrate", {
      image: ecs.ContainerImage.fromRegistry("openfga/openfga:latest"),
      logging: logDriver,
      command: ["migrate", "--datastore-engine", "postgres"],
      environment: {
        OPENFGA_LOG_FORMAT: "json",
        OPENFGA_DATASTORE_URI:
          "postgres://databasestack-pgsingletond13493e2-qnzgztxffsof.ccls2qcgokyz.us-east-1.rds.amazonaws.com:5432/authz?sslmode=require",
        OPENFGA_DATASTORE_USERNAME: "boost",
      },
      secrets: {
        OPENFGA_DATASTORE_PASSWORD: ecs.Secret.fromSsmParameter(pgPasswordParam),
      },
      essential: false,
    });

    migrate.addPortMappings({ containerPort: 9999, protocol: ecs.Protocol.TCP });

    // OpenFGA supports individual environment variables for database connection
    const container = taskDefinition.addContainer("OpenFgaContainer", {
      image: ecs.ContainerImage.fromRegistry("openfga/openfga:latest"),
      command: ["run"],
      logging: logDriver,
      environment: {
        OPENFGA_DATASTORE_ENGINE: "postgres",
        OPENFGA_LOG_FORMAT: "json",
        OPENFGA_PLAYGROUND_ENABLED: "false", // Production default - disabled
        OPENFGA_HTTP_ENABLED: "true",
        OPENFGA_GRPC_ENABLED: "true",
        OPENFGA_DATASTORE_USERNAME: "boost", // plain env is fine
        OPENFGA_AUTHN_METHOD: "preshared", // Use pre-shared key authentication
        OPENFGA_DATASTORE_URI:
          "postgres://databasestack-pgsingletond13493e2-qnzgztxffsof.ccls2qcgokyz.us-east-1.rds.amazonaws.com:5432/authz?sslmode=require",
      },
      secrets: {
        OPENFGA_DATASTORE_PASSWORD: ecs.Secret.fromSsmParameter(pgPasswordParam),
        OPENFGA_AUTHN_PRESHARED_KEYS: ecs.Secret.fromSsmParameter(jwtSecretParam),
      },
      essential: true,
    });

    container.addContainerDependencies({
      container: migrate,
      condition: ecs.ContainerDependencyCondition.SUCCESS,
    });

    // Add port mappings
    container.addPortMappings(
      {
        containerPort: 8080, // HTTP API
        protocol: ecs.Protocol.TCP,
      },
      {
        containerPort: 8081, // gRPC API
        protocol: ecs.Protocol.TCP,
      }
    );

    // ───────────────────────────────────────────────────────────────────────────
    // Application Load Balancer
    // ───────────────────────────────────────────────────────────────────────────
    const alb = new elbv2.ApplicationLoadBalancer(this, "OpenFgaAlb", {
      vpc,
      internetFacing: true,
      securityGroup: albSg,
      loadBalancerName: `${PREFIX}-openfga-alb`,
    });

    // Import certificate for HTTPS (must be in us-east-1 for ALB)
    // If certificateArn is provided, use it; otherwise note that HTTPS requires a certificate
    const certificate = certificateArn
      ? acm.Certificate.fromCertificateArn(this, "OpenFgaCert", certificateArn)
      : undefined;

    // Target group for HTTPS API (port 8080)
    const httpsTargetGroup = new elbv2.ApplicationTargetGroup(this, "OpenFgaHttpsTargetGroup", {
      vpc,
      port: 8080,
      protocol: elbv2.ApplicationProtocol.HTTP,
      targetType: elbv2.TargetType.IP,
      healthCheck: {
        enabled: true,
        path: "/healthz",
        healthyHttpCodes: "200",
        interval: Duration.seconds(60),
        timeout: Duration.seconds(5),
        healthyThresholdCount: 2,
        unhealthyThresholdCount: 3,
      },
    });

    // HTTPS listener (primary)
    if (certificate) {
      const httpsListener = alb.addListener("OpenFgaHttpsListener", {
        port: 443,
        protocol: elbv2.ApplicationProtocol.HTTPS,
        certificates: [certificate],
        sslPolicy: elbv2.SslPolicy.RECOMMENDED,
      });

      httpsListener.addTargetGroups("OpenFgaHttpsTargetGroup", {
        targetGroups: [httpsTargetGroup],
      });

      // HTTP listener - redirect to HTTPS
      alb.addListener("OpenFgaHttpListener", {
        port: 80,
        protocol: elbv2.ApplicationProtocol.HTTP,
        defaultAction: elbv2.ListenerAction.redirect({
          protocol: "HTTPS",
          port: "443",
          permanent: true,
        }),
      });
    } else {
      // If no certificate provided, fall back to HTTP only (not recommended)
      // Log a warning that HTTPS should be configured
      const httpListener = alb.addListener("OpenFgaHttpListener", {
        port: 80,
        protocol: elbv2.ApplicationProtocol.HTTP,
      });

      httpListener.addTargetGroups("OpenFgaHttpTargetGroup", {
        targetGroups: [httpsTargetGroup],
      });
    }

    // ───────────────────────────────────────────────────────────────────────────
    // ECS Fargate Service
    // ───────────────────────────────────────────────────────────────────────────
    const service = new ecs.FargateService(this, "OpenFgaService", {
      cluster,
      taskDefinition,
      desiredCount: 1,
      securityGroups: [openfgaSg],
      vpcSubnets: {
        subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS,
      },
      assignPublicIp: false,
    });

    // Attach service to target group
    service.attachToApplicationTargetGroup(httpsTargetGroup);

    // ───────────────────────────────────────────────────────────────────────────
    // IAM Permissions
    // ───────────────────────────────────────────────────────────────────────────
    const execRole = taskDefinition.executionRole!;

    // Grant CloudWatch Logs permissions
    execRole.addToPrincipalPolicy(
      new iam.PolicyStatement({
        actions: ["logs:CreateLogStream", "logs:PutLogEvents"],
        resources: [logGroup.logGroupArn],
      })
    );

    // Grant SSM parameter read permissions for database password and JWT secret
    pgPasswordParam.grantRead(execRole);
    jwtSecretParam.grantRead(execRole);

    // ───────────────────────────────────────────────────────────────────────────
    // Outputs
    // ───────────────────────────────────────────────────────────────────────────
    new CfnOutput(this, "OpenFgaAlbDns", {
      value: alb.loadBalancerDnsName,
      exportName: "OpenFgaAlbDns",
      description: "OpenFGA ALB DNS name",
    });

    new CfnOutput(this, "OpenFgaAlbUrl", {
      value: certificate
        ? `https://${alb.loadBalancerDnsName}`
        : `http://${alb.loadBalancerDnsName}`,
      exportName: "OpenFgaAlbUrl",
      description: "OpenFGA ALB URL",
    });

    new CfnOutput(this, "OpenFgaServiceName", {
      value: service.serviceName,
      exportName: "OpenFgaServiceName",
      description: "OpenFGA ECS Service name",
    });
  }
}

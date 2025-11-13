// packages/infra/stacks/AppStack.ts
import { CfnOutput, Duration, Fn, RemovalPolicy, Stack, StackProps } from "aws-cdk-lib";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import { FlowLogDestination, Port, SecurityGroup, SubnetType, Vpc } from "aws-cdk-lib/aws-ec2";
import * as ecs from "aws-cdk-lib/aws-ecs";
import * as elbv2 from "aws-cdk-lib/aws-elasticloadbalancingv2";
import * as events from "aws-cdk-lib/aws-events";
import * as targets from "aws-cdk-lib/aws-events-targets";
import * as iam from "aws-cdk-lib/aws-iam";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as lambdaEventSources from "aws-cdk-lib/aws-lambda-event-sources";
import * as lambdaNode from "aws-cdk-lib/aws-lambda-nodejs";
import * as logs from "aws-cdk-lib/aws-logs";
import * as s3 from "aws-cdk-lib/aws-s3";
import { ObjectOwnership } from "aws-cdk-lib/aws-s3";
import * as sqs from "aws-cdk-lib/aws-sqs";
import { NextjsGlobalContainers } from "cdk-nextjs";
import { Construct } from "constructs";
import * as path from "node:path";
import { ConfigParams } from "./ConfigStack";

const PREFIX = "getboost";

export interface AppProps extends StackProps {
  stage: "dev" | "stg" | "prod";
  nameSuffix?: string;
}

export class AppStack extends Stack {
  constructor(scope: Construct, id: string, props: AppProps) {
    super(scope, id, props);
    const { stage } = props;
    // parameters
    const params = new ConfigParams(this, `ConfigParams-${stage}`, stage);

    // ───────────────────────────────────────────────────────────────────────────
    // Shared VPC + DB SG
    // ───────────────────────────────────────────────────────────────────────────
    const vpc = Vpc.fromLookup(this, "SharedVpc", { vpcName: "AppVpc" });
    const appSg = new SecurityGroup(this, `AppSg-${stage}`, {
      vpc,
      allowAllOutbound: true,
      description: `App ${stage} SG`,
    });
    const dbSg = SecurityGroup.fromSecurityGroupId(this, "DbSgImported", Fn.importValue("DbSgId"));
    dbSg.addIngressRule(appSg, Port.tcp(5432), `App ${stage} to Postgres`);

    // ───────────────────────────────────────────────────────────────────────────
    // Logs bucket
    // ───────────────────────────────────────────────────────────────────────────
    const logsBucket = new s3.Bucket(this, `LogsBucket-${stage}`, {
      enforceSSL: true,
      bucketName: `${PREFIX}-logs-${stage.toLowerCase()}`,
      objectOwnership: ObjectOwnership.OBJECT_WRITER,
      lifecycleRules: [{ expiration: Duration.days(30) }],
      removalPolicy: stage === "prod" ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
      autoDeleteObjects: stage !== "prod",
    });

    // ───────────────────────────────────────────────────────────────────────────
    // Scheduled task output bucket
    // ───────────────────────────────────────────────────────────────────────────
    const scheduledDataBucket = new s3.Bucket(this, `ScheduledData-${stage}`, {
      enforceSSL: true,
      bucketName: `${PREFIX}-scheduled-data-${stage.toLowerCase()}`,
      objectOwnership: ObjectOwnership.OBJECT_WRITER,
      lifecycleRules: [{ expiration: Duration.days(60) }],
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      removalPolicy: stage === "prod" ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
      autoDeleteObjects: stage !== "prod",
    });

    // ───────────────────────────────────────────────────────────────────────────
    // Static assets bucket for journey PDFs
    // ───────────────────────────────────────────────────────────────────────────
    const assetsBucket = new s3.Bucket(this, `AssetsBucket-${stage}`, {
      enforceSSL: true,
      bucketName: `${this.account}-${PREFIX}-assets-${stage.toLowerCase()}`,
      objectOwnership: ObjectOwnership.OBJECT_WRITER,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      publicReadAccess: false,
      cors: [
        {
          allowedMethods: [
            s3.HttpMethods.GET,
            s3.HttpMethods.PUT,
            s3.HttpMethods.POST,
            s3.HttpMethods.DELETE,
            s3.HttpMethods.HEAD,
          ],
          allowedOrigins: ["*"],
          allowedHeaders: ["*"],
          exposedHeaders: ["ETag"],
          maxAge: 3000,
        },
      ],
      lifecycleRules: [
        {
          id: "DeleteIncompleteMultipartUploads",
          abortIncompleteMultipartUploadAfter: Duration.days(1),
        },
        {
          id: "TransitionToIA",
          transitions: [
            {
              storageClass: s3.StorageClass.INFREQUENT_ACCESS,
              transitionAfter: Duration.days(30),
            },
          ],
        },
        {
          id: "TransitionToGlacier",
          transitions: [
            {
              storageClass: s3.StorageClass.GLACIER,
              transitionAfter: Duration.days(90),
            },
          ],
        },
      ],
      removalPolicy: stage === "prod" ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
      autoDeleteObjects: stage !== "prod",
    });

    // ───────────────────────────────────────────────────────────────────────────
    // SQS events + consumer
    // ───────────────────────────────────────────────────────────────────────────

    // Create dead-letter queue for handling poison messages
    const eventsDLQ = new sqs.Queue(this, `EventsDLQ-${stage}`, {
      queueName: `${PREFIX}-events-dlq-${stage.toLowerCase()}`,
      visibilityTimeout: Duration.seconds(30),
      retentionPeriod: Duration.days(14), // Longer retention for DLQ to allow investigation
    });

    const eventsQ = new sqs.Queue(this, `EventsQ-${stage}`, {
      queueName: `${PREFIX}-events-${stage.toLowerCase()}`,
      visibilityTimeout: Duration.seconds(45),
      retentionPeriod: Duration.days(4),
      deadLetterQueue: {
        maxReceiveCount: 5,
        queue: eventsDLQ,
      },
    });

    const lambdaExternalModules = [
      "mysql2",
      "better-sqlite3",
      "pg-query-stream",
      "oracledb",
      "mysql",
      "tedious",
      "sqlite3",
      "@boost/web",
      "@boost/infra",
      "next",
      "react",
      "react-dom",
      "turbo",
    ];

    const eventsConsumer = new lambdaNode.NodejsFunction(this, `EventsConsumer-${stage}`, {
      entry: path.join(__dirname, "..", "..", "..", "apps", "metrics-worker", "index.ts"),
      runtime: lambda.Runtime.NODEJS_20_X,
      functionName: `${PREFIX}-events-consumer-${stage.toLowerCase()}`,
      memorySize: 512,
      timeout: Duration.seconds(30),
      vpc,
      securityGroups: [appSg],
      bundling: {
        // Only bundle what's actually imported by the worker
        externalModules: lambdaExternalModules,
        minify: false,
        target: "node20",
        tsconfig: path.join(__dirname, "..", "..", "..", "apps", "metrics-worker", "tsconfig.json"),
      },
      environment: {
        STAGE: stage,
        PG_HOST: process.env.PG_HOST ?? "",
        PG_PORT: process.env.PG_PORT ?? "5432",
        PG_USER: process.env.PG_USER ?? "",
        PG_PASSWORD: process.env.PG_PASSWORD ?? "",
        PG_DATABASE: "boost",
        EVENTS_QUEUE_URL: eventsQ.queueUrl,
      },
    });

    eventsConsumer.addEventSource(
      new lambdaEventSources.SqsEventSource(eventsQ, {
        batchSize: 10,
        reportBatchItemFailures: true,
      })
    );

    // CloudWatch log group for events consumer
    new logs.LogGroup(this, `EventsConsumerLogGroup-${stage}`, {
      logGroupName: `/aws/lambda/${eventsConsumer.functionName}`,
      retention: stage === "prod" ? logs.RetentionDays.ONE_MONTH : logs.RetentionDays.ONE_WEEK,
      removalPolicy: stage === "prod" ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
    });

    // ───────────────────────────────────────────────────────────────────────────
    // Scheduled tasks
    // ───────────────────────────────────────────────────────────────────────────
    const baseLambdaEnv = {
      STAGE: stage,
      PG_HOST: process.env.PG_HOST ?? "",
      PG_PORT: process.env.PG_PORT ?? "5432",
      PG_USER: process.env.PG_USER ?? "",
      PG_DATABASE: "boost",
      LOG_LEVEL: process.env.LOG_LEVEL ?? (stage === "prod" ? "info" : "debug"),
      AWS_NODEJS_CONNECTION_REUSE_ENABLED: "1",
    };

    const scheduledTsconfig = path.join(
      __dirname,
      "..",
      "..",
      "..",
      "apps",
      "scheduled-tasks",
      "tsconfig.json"
    );

    const scheduledTasksFunction = new lambdaNode.NodejsFunction(this, `ScheduledTasks-${stage}`, {
      entry: path.join(__dirname, "..", "..", "..", "apps", "scheduled-tasks", "src", "index.ts"),
      runtime: lambda.Runtime.NODEJS_20_X,
      functionName: `${PREFIX}-scheduled-tasks-${stage.toLowerCase()}`,
      memorySize: 768,
      timeout: Duration.seconds(90),
      vpc,
      securityGroups: [appSg],
      bundling: {
        // React and react-dom need to be bundled for React Email rendering
        externalModules: lambdaExternalModules.filter(
          (mod) => mod !== "react" && mod !== "react-dom"
        ),
        minify: false,
        target: "node20",
        format: lambdaNode.OutputFormat.CJS,
        tsconfig: scheduledTsconfig,
      },
      logRetention: stage === "prod" ? logs.RetentionDays.ONE_MONTH : logs.RetentionDays.ONE_WEEK,
      environment: {
        ...baseLambdaEnv,
        PG_PASSWORD: params.pgPasswordParam.stringValue,
        RESEND_API_KEY: params.resendApiKeyParam.stringValue,
        SCHEDULED_DATA_BUCKET_NAME: scheduledDataBucket.bucketName,
        SNS_ALERT_TOPIC_ARN: Fn.importValue(`AlertTopicArn-${stage}`),
      },
    });

    scheduledDataBucket.grantReadWrite(scheduledTasksFunction);

    params.pgPasswordParam.grantRead(scheduledTasksFunction);
    params.resendApiKeyParam.grantRead(scheduledTasksFunction);

    scheduledTasksFunction.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["sns:Publish"],
        resources: [Fn.importValue(`AlertTopicArn-${stage}`)],
      })
    );

    new events.Rule(this, `PlanExpirationSchedule-${stage}`, {
      description: `Daily plan expiration notifications for ${stage}`,
      schedule: events.Schedule.cron({ minute: "0", hour: "13" }),
      enabled: stage !== "dev",
      targets: [
        new targets.LambdaFunction(scheduledTasksFunction, {
          event: events.RuleTargetInput.fromObject({ task: "PLAN_EXPIRATION" }),
        }),
      ],
    });

    new events.Rule(this, `VerificationCleanupSchedule-${stage}`, {
      description: `Daily verification token cleanup for ${stage}`,
      schedule: events.Schedule.cron({ minute: "15", hour: "6" }),
      targets: [
        new targets.LambdaFunction(scheduledTasksFunction, {
          event: events.RuleTargetInput.fromObject({ task: "VERIFICATION_TOKEN_CLEANUP" }),
        }),
      ],
    });

    new events.Rule(this, `WeeklySummarySchedule-${stage}`, {
      description: `Weekly tenant activity summary for ${stage}`,
      schedule: events.Schedule.cron({ weekDay: "MON", hour: "12", minute: "0" }),
      enabled: stage === "prod",
      targets: [
        new targets.LambdaFunction(scheduledTasksFunction, {
          event: events.RuleTargetInput.fromObject({ task: "WEEKLY_ACTIVITY_SUMMARY" }),
        }),
      ],
    });

    // ───────────────────────────────────────────────────────────────────────────
    // Next.js Global Containers (ECS Fargate + CloudFront)
    // ───────────────────────────────────────────────────────────────────────────
    const aliasesByStage: Record<AppProps["stage"], string[]> = {
      prod: ["getboost.tech", "www.getboost.tech", "*.getboost.tech"],
      stg: ["staging.getboost.tech", "*.staging.getboost.tech"],
      dev: ["dev.getboost.tech", "*.dev.getboost.tech"],
    };

    const aliases = aliasesByStage[stage];
    const apexByStage: Record<AppProps["stage"], string> = {
      prod: "getboost.tech",
      stg: "staging.getboost.tech",
      dev: "dev.getboost.tech",
    };

    // ───────────────────────────────────────────────────────────────────────────
    // Import Shared ALB
    // ───────────────────────────────────────────────────────────────────────────
    const sharedAlbArn = Fn.importValue("SharedAlbArn");
    const sharedAlbDnsName = Fn.importValue("SharedAlbDnsName");
    const sharedAlbSgId = Fn.importValue("SharedAlbSecurityGroupId");

    // Import the shared ALB
    // Note: When passing an existing load balancer, ApplicationLoadBalancedFargateService
    // will create its own listener. We'll use that listener for adding host-header rules.
    const sharedAlb = elbv2.ApplicationLoadBalancer.fromApplicationLoadBalancerAttributes(
      this,
      "SharedAlb",
      {
        loadBalancerArn: sharedAlbArn,
        loadBalancerDnsName: sharedAlbDnsName,
        securityGroupId: sharedAlbSgId,
        vpc, // Required when using addTargetGroups on imported ALB
      }
    );

    // Import shared ALB security group for ingress rules
    const sharedAlbSg = SecurityGroup.fromSecurityGroupId(
      this,
      "SharedAlbSgImported",
      sharedAlbSgId
    );

    // CloudFront Function to preserve viewer host in a custom header
    const viewerHostFn = new cloudfront.Function(this, `ViewerHostFn-${stage}`, {
      functionName: `${PREFIX}-viewer-host-${stage.toLowerCase()}`,
      autoPublish: true,
      code: cloudfront.FunctionCode.fromInline(
        `
function handler(event) {
  var req = event.request;
  var host = req.headers.host && req.headers.host.value;
  if (host) {
    // Preferred explicit header
    req.headers['x-viewer-host'] = { value: host };
    // Legacy/back-compat if you also read this
    req.headers['x-forwarded-host'] = { value: host };
  }
  return req;
}
  `.trim()
      ),
    });

    const edgeCert = acm.Certificate.fromCertificateArn(
      this,
      `EdgeCert-${stage}`,
      "arn:aws:acm:us-east-1:643067045673:certificate/dc1f5de5-689e-49e3-b7db-ab5f0f6148c3"
    );

    const apexForEnv = apexByStage[stage];
    const desiredCountByStage: Record<AppProps["stage"], number> = {
      dev: 1,
      stg: 1,
      prod: 1,
    };

    process.env.NEXT_PUBLIC_APEX_DOMAIN = apexForEnv;

    const lg = new logs.LogGroup(this, `WebLogs-${stage}`, {
      logGroupName: `/ecs/web-${stage}`,
      retention: stage === "prod" ? logs.RetentionDays.ONE_MONTH : logs.RetentionDays.ONE_WEEK,
      removalPolicy: stage === "prod" ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
    });
    const logDriver = new ecs.AwsLogDriver({
      logGroup: lg,
      streamPrefix: "web",
    });

    const storeIdByApex: Record<AppProps["stage"], string> = {
      prod: "01K9XK9599C5QDH0GMY4HV1CEG",
      stg: "01K9XK9M65F198WR2E52X6BB2X",
      dev: "01K9XKA1A1EB6SG70TVKQ0FCZ7",
    };

    const nextjs = new NextjsGlobalContainers(this, `Nextjs-${stage}`, {
      healthCheckPath: "/api/health",
      buildContext: path.join(__dirname, "../../../"),
      relativePathToPackage: "apps/web",
      buildCommand: "pnpm run build",
      overrides: {
        nextjsDistribution: {
          distributionProps: {
            comment: `${PREFIX}-${stage} web`,
            logBucket: logsBucket,
            logFilePrefix: `cloudfront-logs/${stage}`,
            httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
            domainNames: aliases,
            certificate: edgeCert,
          },
        },
        // VPC flow logs (optional)
        nextjsVpc: {
          vpcProps: {
            flowLogs: {
              s3FlowLogs: {
                destination: FlowLogDestination.toS3(logsBucket, `vpc-flow-logs/${stage}`),
              },
            },
          },
        },
        nextjsGlobalContainers: {
          nextjsBuildProps: {
            builderImageProps: {
              exclude: [
                ".git",
                ".github",
                "infra",
                "cdk.out",
                "node_modules",
                "apps/metrics-worker/dist",
                "apps/metrics-worker/node_modules",
                "**/*.test.*",
                "**/__tests__/**",
                "automation",
                "scripts",
              ],
              envVarNames: ["NEXT_PUBLIC_APEX_DOMAIN"],
            },
          },
          nextjsVpcProps: { vpc },
        },
        nextjsContainers: {
          albFargateServiceProps: {
            loadBalancer: sharedAlb, // Use shared ALB instead of creating a new one
            desiredCount: desiredCountByStage[stage],
            securityGroups: [appSg],
            taskSubnets: { subnetType: SubnetType.PRIVATE_WITH_EGRESS },
            assignPublicIp: false,
          },
          taskImageOptions: {
            environment: {
              STAGE: stage,
              PG_HOST: process.env.PG_HOST ?? "",
              PG_PORT: process.env.PG_PORT ?? "5432",
              PG_USER: process.env.PG_USER ?? "",
              PG_DATABASE: "boost",
              EVENTS_QUEUE_URL: eventsQ.queueUrl,
              NEXT_PUBLIC_APEX_DOMAIN: apexForEnv,
              ASSETS_BUCKET_NAME: assetsBucket.bucketName,
              RATE_LIMIT_TABLE_NAME: "boost-global-rate-limit",
              DISABLE_ENGAGEMENT_NOTIFICATIONS: "false",
              LOG_LEVEL: process.env.LOG_LEVEL ?? (stage === "dev" ? "debug" : "info"),
              SNS_ALERT_TOPIC_ARN: Fn.importValue(`AlertTopicArn-${stage}`),
              AUTH_TRUST_HOST: "1",
              AUTH_URL: `https://${apexForEnv}`,
              CONTENTFUL_SPACE_ID: "gh7cccerlnzb",
              CONTENTFUL_ACCESS_TOKEN: process.env.CONTENTFUL_ACCESS_TOKEN ?? "",
              OPENFGA_STORE_ID: storeIdByApex[stage],
              OPENFGA_API_URL: "https://authz.getboost.tech",
            },
            secrets: {
              PG_PASSWORD: ecs.Secret.fromSsmParameter(params.pgPasswordParam),
              JWT_SECRET: ecs.Secret.fromSsmParameter(params.jwtSecretParam),
              AUTH_SECRET: ecs.Secret.fromSsmParameter(params.authSecretParam),
              RESEND_API_KEY: ecs.Secret.fromSsmParameter(params.resendApiKeyParam),
              NEXT_SERVER_ACTIONS_ENCRYPTION_KEY: ecs.Secret.fromSsmParameter(
                params.nextServerActionsEncryptionKeyParam
              ),
              OPENFGA_AUTH_TOKEN: ecs.Secret.fromSsmParameter(params.jwtSecretParam),
            },
            logDriver: logDriver,
          },
        },
      },
    });

    // ───────────────────────────────────────────────────────────────────────────
    // Stage-specific Target Group and Host-Header Routing
    // ───────────────────────────────────────────────────────────────────────────
    // Create a target group for this stage
    const stageTargetGroup = new elbv2.ApplicationTargetGroup(this, `StageTargetGroup-${stage}`, {
      vpc,
      port: 3000,
      protocol: elbv2.ApplicationProtocol.HTTP,
      targetType: elbv2.TargetType.IP,
      healthCheck: {
        enabled: true,
        path: "/api/health",
        interval: Duration.seconds(30),
        timeout: Duration.seconds(5),
        healthyThresholdCount: 2,
        unhealthyThresholdCount: 3,
      },
      deregistrationDelay: Duration.seconds(30),
    });

    // Attach the ECS service to the stage-specific target group
    nextjs.nextjsContainers.albFargateService.service.attachToApplicationTargetGroup(
      stageTargetGroup
    );

    // Get the listener created by ApplicationLoadBalancedFargateService
    // This listener is created when we pass an existing load balancer
    const listener = nextjs.nextjsContainers.albFargateService.listener;

    // Add listener rule to route traffic based on host header for this stage
    // Priority: prod=100, stg=200, dev=300 (lower number = higher priority)
    const priorityByStage: Record<AppProps["stage"], number> = {
      prod: 100,
      stg: 200,
      dev: 300,
    };

    listener.addTargetGroups(`StageHostRule-${stage}`, {
      priority: priorityByStage[stage],
      conditions: [elbv2.ListenerCondition.hostHeaders(aliases)],
      targetGroups: [stageTargetGroup],
    });

    // Allow shared ALB security group to access app containers
    appSg.addIngressRule(
      sharedAlbSg,
      Port.tcp(3000),
      `Allow shared ALB access to Next.js containers (${stage})`
    );

    const serviceTaskRole = nextjs.nextjsContainers.albFargateService.taskDefinition.taskRole;

    const execRole = nextjs.nextjsContainers.albFargateService.taskDefinition.executionRole!;

    params.pgPasswordParam.grantRead(execRole);
    params.jwtSecretParam.grantRead(execRole);
    params.authSecretParam.grantRead(execRole);
    params.resendApiKeyParam.grantRead(execRole);
    params.pgPasswordParam.grantRead(serviceTaskRole);
    params.jwtSecretParam.grantRead(serviceTaskRole);
    params.authSecretParam.grantRead(serviceTaskRole);
    params.resendApiKeyParam.grantRead(serviceTaskRole);
    // Allow server to send to eventsQ and Bedrock (your earlier perms)
    eventsQ.grantSendMessages(serviceTaskRole);
    serviceTaskRole.addToPrincipalPolicy(
      new iam.PolicyStatement({
        actions: ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"],
        resources: ["*"],
      })
    );

    // Grant containers permissions to access the assets bucket
    assetsBucket.grantReadWrite(serviceTaskRole);
    assetsBucket.grantPutAcl(serviceTaskRole);

    // Grant containers permissions to access the rate limit table
    serviceTaskRole.addToPrincipalPolicy(
      new iam.PolicyStatement({
        actions: [
          "dynamodb:GetItem",
          "dynamodb:PutItem",
          "dynamodb:DeleteItem",
          "dynamodb:UpdateItem",
          "dynamodb:Query",
          "dynamodb:Scan",
        ],
        resources: ["arn:aws:dynamodb:*:*:table/boost-global-rate-limit"],
      })
    );

    // Grant containers permissions to publish to SNS for alerts
    serviceTaskRole.addToPrincipalPolicy(
      new iam.PolicyStatement({
        actions: ["sns:Publish"],
        resources: [Fn.importValue(`AlertTopicArn-${stage}`)],
      })
    );

    // ───────────────────────────────────────────────────────────────────────────
    // CloudFront behaviors for API & SSE (POST fix: no AWS-sig collisions)
    // ───────────────────────────────────────────────────────────────────────────
    const dist = nextjs.nextjsDistribution.distribution;

    const cfnDist = dist.node.defaultChild as cloudfront.CfnDistribution;

    // Disable caching for default behavior (HTML/SSR)
    cfnDist.addPropertyOverride(
      "DistributionConfig.DefaultCacheBehavior.CachePolicyId",
      cloudfront.CachePolicy.CACHING_DISABLED.cachePolicyId
    );

    // Forward all viewer headers to origin (includes Host → your middleware sees subdomain)
    cfnDist.addPropertyOverride(
      "DistributionConfig.DefaultCacheBehavior.OriginRequestPolicyId",
      cloudfront.OriginRequestPolicy.ALL_VIEWER_AND_CLOUDFRONT_2022.originRequestPolicyId
    );

    // Attach the CloudFront Function on viewer-request for the default behavior
    cfnDist.addPropertyOverride("DistributionConfig.DefaultCacheBehavior.FunctionAssociations", {
      Quantity: 1,
      Items: [
        {
          EventType: "viewer-request",
          FunctionARN: viewerHostFn.functionArn,
        },
      ],
    });

    cfnDist.addPropertyDeletionOverride(
      "DistributionConfig.ResponseHeadersPolicyConfig.SecurityHeadersConfig.FrameOptions"
    );

    // ───────────────────────────────────────────────────────────────────────────
    // Outputs
    // ───────────────────────────────────────────────────────────────────────────
    new CfnOutput(this, `NextUrl-${stage}`, {
      value: `https://${apexForEnv}`,
      exportName: `NextUrl-${stage}`,
    });

    new CfnOutput(this, `EventsDLQUrl-${stage}`, {
      value: eventsDLQ.queueUrl,
      exportName: `EventsDLQUrl-${stage}`,
      description: "Dead Letter Queue URL for events processing",
    });

    new CfnOutput(this, `AssetsBucketName-${stage}`, {
      value: assetsBucket.bucketName,
      exportName: `AssetsBucketName-${stage}`,
      description: "S3 bucket name for storing journey PDFs and other assets",
    });

    new CfnOutput(this, `AssetsBucketArn-${stage}`, {
      value: assetsBucket.bucketArn,
      exportName: `AssetsBucketArn-${stage}`,
      description: "S3 bucket ARN for storing journey PDFs and other assets",
    });

    new CfnOutput(this, `ScheduledDataBucketName-${stage}`, {
      value: scheduledDataBucket.bucketName,
      exportName: `ScheduledDataBucketName-${stage}`,
      description: "S3 bucket name for storing scheduled task outputs",
    });

    new CfnOutput(this, `ServiceTaskRoleArn-${stage}`, {
      value: serviceTaskRole.roleArn,
      exportName: `ServiceTaskRoleArn-${stage}`,
      description: "ARN of the ECS service task role",
    });
  }
}

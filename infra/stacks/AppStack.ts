// packages/infra/stacks/AppStack.ts
import { CfnOutput, Duration, Fn, RemovalPolicy, Stack, StackProps } from "aws-cdk-lib";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import { FlowLogDestination, Port, SecurityGroup, SubnetType, Vpc } from "aws-cdk-lib/aws-ec2";
import * as ecs from "aws-cdk-lib/aws-ecs";
import * as iam from "aws-cdk-lib/aws-iam";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as lambdaEventSources from "aws-cdk-lib/aws-lambda-event-sources";
import * as lambdaNode from "aws-cdk-lib/aws-lambda-nodejs";
import * as logs from "aws-cdk-lib/aws-logs";
import * as s3 from "aws-cdk-lib/aws-s3";
import { ObjectOwnership } from "aws-cdk-lib/aws-s3";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as ssm from "aws-cdk-lib/aws-ssm";
import { NextjsGlobalContainers } from "cdk-nextjs";
import { Construct } from "constructs";
import * as path from "node:path";

const PREFIX = "getboost";

export interface AppProps extends StackProps {
  stage: "dev" | "stg" | "prod";
  nameSuffix?: string;
}

export class AppStack extends Stack {
  constructor(scope: Construct, id: string, props: AppProps) {
    super(scope, id, props);
    const { stage } = props;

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
        externalModules: [
          // Database drivers that aren't needed for PostgreSQL-only Lambda
          "mysql2",
          "better-sqlite3",
          "pg-query-stream",
          "oracledb",
          "mysql",
          "tedious",
          "sqlite3",
          // Exclude web app dependencies
          "@boost/web",
          "@boost/infra",
          "next",
          "react",
          "react-dom",
          "turbo",
        ],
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
        PG_DATABASE: process.env.PG_DATABASE ?? "boost",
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
    const stageLower = stage.toLowerCase();

    const toOptionalNumber = (value?: string) => {
      if (!value) {
        return undefined;
      }

      const parsed = Number(value);

      if (Number.isNaN(parsed)) {
        throw new Error(`Invalid numeric value provided for secret version: ${value}`);
      }

      return parsed;
    };

    const requiredSecretParameters: Array<{ envName: string; defaultPath: string }> = [
      { envName: "PG_PASSWORD", defaultPath: `/${PREFIX}/${stageLower}/database/pg-password` },
      { envName: "JWT_SECRET", defaultPath: `/${PREFIX}/${stageLower}/web/jwt-secret` },
      { envName: "AUTH_SECRET", defaultPath: `/${PREFIX}/${stageLower}/web/auth-secret` },
    ];

    const optionalSecretParameters: Array<{ envName: string }> = [
      { envName: "GOOGLE_FONTS_API_KEY" },
      { envName: "RESEND_API_KEY" },
    ];

    const secretConfigurations = [
      ...requiredSecretParameters.map(({ envName, defaultPath }) => ({
        envName,
        parameterName: process.env[`${envName}_SSM_PARAMETER_NAME`] ?? defaultPath,
        required: true,
      })),
      ...optionalSecretParameters.map(({ envName }) => ({
        envName,
        parameterName: process.env[`${envName}_SSM_PARAMETER_NAME`] ?? "",
        required: false,
      })),
    ];

    const webTaskSecrets: Record<string, ecs.Secret> = secretConfigurations
      .filter(({ envName, parameterName, required }) => {
        if (!parameterName) {
          if (required) {
            throw new Error(
              `Missing secure parameter name for ECS secret ${envName}. Set ${envName}_SSM_PARAMETER_NAME to override the default.`
            );
          }

          return false;
        }

        return true;
      })
      .reduce<Record<string, ecs.Secret>>((acc, { envName, parameterName }) => {
        const versionEnvVar = process.env[`${envName}_SSM_PARAMETER_VERSION`];

        acc[envName] = ecs.Secret.fromSsmParameter(
          ssm.StringParameter.fromSecureStringParameterAttributes(
            this,
            `${envName}SecretParameter-${stage}`,
            {
              parameterName,
              version: toOptionalNumber(versionEnvVar),
            }
          )
        );

        return acc;
      }, {});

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
              PG_DATABASE: process.env.PG_DATABASE ?? "boost",
              EVENTS_QUEUE_URL: eventsQ.queueUrl,
              NEXT_PUBLIC_APEX_DOMAIN: apexForEnv,
              ASSETS_BUCKET_NAME: assetsBucket.bucketName,
              RATE_LIMIT_TABLE_NAME: "boost-global-rate-limit",
              DISABLE_ENGAGEMENT_NOTIFICATIONS: "false",
              LOG_LEVEL: process.env.LOG_LEVEL ?? (stage === "prod" ? "info" : "debug"),
              SNS_ALERT_TOPIC_ARN: Fn.importValue(`AlertTopicArn-${stage}`),
            },
            secrets: webTaskSecrets,
          },
        },
      },
    });

    const albSecurityGroups =
      nextjs.nextjsContainers.albFargateService.loadBalancer.connections.securityGroups;
    if (albSecurityGroups.length > 0) {
      appSg.addIngressRule(
        albSecurityGroups[0],
        Port.tcp(3000),
        `Allow ALB access to Next.js containers (${stage})`
      );
    }

    const serviceTaskRole = nextjs.nextjsContainers.albFargateService.taskDefinition.taskRole;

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
      cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER.originRequestPolicyId
    );

    // Ensure the default behavior sends all viewer headers except Host (you already do this)
    cfnDist.addPropertyOverride(
      "DistributionConfig.DefaultCacheBehavior.OriginRequestPolicyId",
      cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER.originRequestPolicyId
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
      value: nextjs.url,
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
  }
}

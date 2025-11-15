import { CfnOutput, Fn, Stack, StackProps } from "aws-cdk-lib";
import * as iam from "aws-cdk-lib/aws-iam";
import * as logs from "aws-cdk-lib/aws-logs";
import * as sfn from "aws-cdk-lib/aws-stepfunctions";
import { Construct } from "constructs";

export interface StepFunctionsProps extends StackProps {
  stage: "dev" | "stg" | "prod";
}

export class StepFunctionsStack extends Stack {
  public readonly stateMachine: sfn.StateMachine;
  constructor(scope: Construct, id: string, props: StepFunctionsProps) {
    super(scope, id, props);

    // Import the assets bucket name from AppStack
    const assetsBucketName = Fn.importValue(`AssetsBucketName-${props.stage}`);

    // Build the output S3 URI from journeyId + execution name
    const buildUris = new sfn.Pass(this, "BuildOutputUri", {
      parameters: {
        "journeyId.$": "$.journeyId",
        "modelId.$": "$.modelId",
        "accept.$": "$.accept",
        "contentType.$": "$.contentType",
        "s3InputUri.$": "$.s3InputUri", // provided by caller
        "s3OutputUri.$": "$.s3OutputUri",
      },
    });

    // Optimized Bedrock integration (dynamic ModelId + S3 IO)
    const invoke = new sfn.CustomState(this, "InvokeBedrock", {
      stateJson: {
        Type: "Task",
        Resource: "arn:aws:states:::bedrock:invokeModel",
        Parameters: {
          "ModelId.$": "$.modelId",
          "ContentType.$": "$.contentType",
          "Accept.$": "$.accept",
          Input: { "S3Uri.$": "$.s3InputUri" },
          Output: { "S3Uri.$": "$.s3OutputUri" },
        },
        ResultPath: "$.invokeResult",
        End: true,
      },
    });

    this.stateMachine = new sfn.StateMachine(this, "BedrockInvokeSfn", {
      stateMachineName: `boost-bedrock-invoke-sfn-${props.stage}`,
      definition: sfn.Chain.start(buildUris).next(invoke),
      tracingEnabled: true,
      logs: {
        destination: new logs.LogGroup(this, "BedrockSfnLogs", {
          retention: logs.RetentionDays.ONE_WEEK,
        }),
        level: sfn.LogLevel.ALL,
      },
    });

    // IAM: Bedrock + S3 (least-privilege, prefix-scoped)
    this.stateMachine.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["bedrock:InvokeModel"],
        resources: ["*"],
      })
    );
    this.stateMachine.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["s3:GetObject", "s3:GetObjectVersion"],
        resources: [Fn.join("", ["arn:aws:s3:::", assetsBucketName, "/*"])],
      })
    );
    this.stateMachine.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["s3:PutObject", "s3:AbortMultipartUpload"],
        resources: [Fn.join("", ["arn:aws:s3:::", assetsBucketName, "/*"])],
      })
    );

    // Grant the AppStack service task role permission to start executions
    const serviceTaskRoleArn = Fn.importValue(`ServiceTaskRoleArn-${props.stage}`);
    const serviceTaskRole = iam.Role.fromRoleArn(
      this,
      `ServiceTaskRole-${props.stage}`,
      serviceTaskRoleArn
    );
    this.stateMachine.grantStartExecution(serviceTaskRole);

    // Output the Step Function ARN for use by other stacks
    new CfnOutput(this, `BedrockSfnArn-${props.stage}`, {
      value: this.stateMachine.stateMachineArn,
      exportName: `BedrockSfnArn-${props.stage}`,
      description: "ARN of the Bedrock Step Functions state machine",
    });
  }
}

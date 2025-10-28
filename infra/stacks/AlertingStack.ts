import { CfnOutput, Stack, StackProps } from "aws-cdk-lib";
import * as iam from "aws-cdk-lib/aws-iam";
import * as sns from "aws-cdk-lib/aws-sns";
import { Construct } from "constructs";

export interface AlertingStackProps extends StackProps {
  stage: "dev" | "stg" | "prod";
}

export class AlertingStack extends Stack {
  public readonly alertTopic: sns.Topic;

  constructor(scope: Construct, id: string, props: AlertingStackProps) {
    super(scope, id, props);

    // Create SNS topic for alerts
    this.alertTopic = new sns.Topic(this, "AlertTopic", {
      topicName: `boost-alerts-${props.stage}`,
      displayName: `Boost App Alerts - ${props.stage.toUpperCase()}`,
    });

    // Subscribe email to the topic for email notifications
    new sns.Subscription(this, "EmailSubscription", {
      topic: this.alertTopic,
      protocol: sns.SubscriptionProtocol.EMAIL,
      endpoint: "alex@getboost.tech",
    });

    // Create IAM role for Lambda functions to publish to SNS
    const snsPublishRole = new iam.Role(this, "SnsPublishRole", {
      assumedBy: new iam.ServicePrincipal("lambda.amazonaws.com"),
      inlinePolicies: {
        SnsPublishPolicy: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ["sns:Publish"],
              resources: [this.alertTopic.topicArn],
            }),
          ],
        }),
      },
    });

    // Outputs
    new CfnOutput(this, "AlertTopicArn", {
      value: this.alertTopic.topicArn,
      exportName: `AlertTopicArn-${props.stage}`,
    });

    new CfnOutput(this, "SnsPublishRoleArn", {
      value: snsPublishRole.roleArn,
      exportName: `SnsPublishRoleArn-${props.stage}`,
    });
  }
}

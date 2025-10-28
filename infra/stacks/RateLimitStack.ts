import { CfnOutput, RemovalPolicy, Stack, StackProps } from "aws-cdk-lib";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as iam from "aws-cdk-lib/aws-iam";
import { Construct } from "constructs";

export class RateLimitStack extends Stack {
  public readonly rateLimitTable: dynamodb.Table;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // ───────────────────────────────────────────────────────────────────────────
    // Singleton DynamoDB Table for Rate Limiting
    // ───────────────────────────────────────────────────────────────────────────
    this.rateLimitTable = new dynamodb.Table(this, "RateLimitTable", {
      tableName: "boost-global-rate-limit",
      partitionKey: {
        name: "pk",
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: "ttl",
      removalPolicy: RemovalPolicy.RETAIN, // Keep the singleton table
      pointInTimeRecovery: true,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
    });

    // ───────────────────────────────────────────────────────────────────────────
    // Outputs
    // ───────────────────────────────────────────────────────────────────────────
    new CfnOutput(this, "RateLimitTableName", {
      value: this.rateLimitTable.tableName,
      exportName: "RateLimitTableName",
      description: "DynamoDB table name for rate limiting",
    });

    new CfnOutput(this, "RateLimitTableArn", {
      value: this.rateLimitTable.tableArn,
      exportName: "RateLimitTableArn",
      description: "DynamoDB table ARN for rate limiting",
    });
  }

  /**
   * Grant read/write permissions to the rate limit table for a given role
   */
  public grantRateLimitAccess(role: iam.IRole): void {
    this.rateLimitTable.grantReadWriteData(role);
  }
}

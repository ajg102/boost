import { CfnOutput, RemovalPolicy, SecretValue, Stack, StackProps } from "aws-cdk-lib";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as rds from "aws-cdk-lib/aws-rds";
import { Construct } from "constructs";

export class DatabaseStack extends Stack {
  public readonly vpc: ec2.Vpc;
  public readonly db: rds.DatabaseInstance;
  public readonly dbSg: ec2.SecurityGroup;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // Shared VPC for all stages
    this.vpc = new ec2.Vpc(this, "AppVpc", {
      vpcName: "AppVpc",
      natGateways: 1,
      subnetConfiguration: [
        { name: "public", subnetType: ec2.SubnetType.PUBLIC },
        { name: "private", subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      ],
    });

    this.dbSg = new ec2.SecurityGroup(this, "DbSg", { vpc: this.vpc, allowAllOutbound: true });

    this.db = new rds.DatabaseInstance(this, "PgSingleton", {
      vpc: this.vpc,
      securityGroups: [this.dbSg],
      engine: rds.DatabaseInstanceEngine.postgres({ version: rds.PostgresEngineVersion.VER_16 }),
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.T4G, ec2.InstanceSize.MICRO),
      allocatedStorage: 20,
      multiAz: false,
      publiclyAccessible: false,
      deletionProtection: false,
      removalPolicy: RemovalPolicy.SNAPSHOT,
      credentials: rds.Credentials.fromPassword(
        "boost",
        SecretValue.unsafePlainText(process.env.DB_MASTER_PASSWORD || "")
      ),
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      databaseName: "boost",
    });

    new CfnOutput(this, "VpcId", { value: this.vpc.vpcId, exportName: "SharedVpcId" });
    new CfnOutput(this, "DbEndpoint", {
      value: this.db.instanceEndpoint.hostname,
      exportName: "DbEndpoint",
    });
    new CfnOutput(this, "DbPort", {
      value: this.db.instanceEndpoint.port.toString(),
      exportName: "DbPort",
    });
    new CfnOutput(this, "DbSgId", { value: this.dbSg.securityGroupId, exportName: "DbSgId" });
  }
}

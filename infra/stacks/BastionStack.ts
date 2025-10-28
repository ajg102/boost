import { CfnOutput, Fn, Stack, StackProps } from "aws-cdk-lib";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as iam from "aws-cdk-lib/aws-iam";
import { Construct } from "constructs";

export class BastionStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // Import the shared VPC created by DatabaseStack (concrete lookup by name)
    const vpc = ec2.Vpc.fromLookup(this, "SharedVpc", { vpcName: "AppVpc" });

    // Security group for the bastion (egress-only)
    const bastionSg = new ec2.SecurityGroup(this, "BastionSg", {
      vpc,
      description: "SSM bastion",
      allowAllOutbound: true,
    });

    // Allow the bastion to reach Postgres on 5432 by granting ingress on the DB SG
    const dbSg = ec2.SecurityGroup.fromSecurityGroupId(
      this,
      "DbSgImported",
      Fn.importValue("DbSgId")
    );
    dbSg.addIngressRule(bastionSg, ec2.Port.tcp(5432), "Bastion to Postgres 5432");

    // Instance role with SSM core permissions
    const role = new iam.Role(this, "BastionRole", {
      assumedBy: new iam.ServicePrincipal("ec2.amazonaws.com"),
      managedPolicies: [iam.ManagedPolicy.fromAwsManagedPolicyName("AmazonSSMManagedInstanceCore")],
    });

    // Private, no public IP, connects out via your NAT
    const instance = new ec2.Instance(this, "Bastion", {
      vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      securityGroup: bastionSg,
      role,
      ssmSessionPermissions: true, // adds extra inline perms for Session Manager
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.T4G, ec2.InstanceSize.NANO),
      machineImage: ec2.MachineImage.latestAmazonLinux2023({
        cpuType: ec2.AmazonLinuxCpuType.ARM_64,
      }),
    });

    // Helpful outputs
    new CfnOutput(this, "BastionInstanceId", {
      value: instance.instanceId,
      exportName: "BastionInstanceId",
    });
    new CfnOutput(this, "BastionSecurityGroupId", {
      value: bastionSg.securityGroupId,
      exportName: "BastionSecurityGroupId",
    });
  }
}

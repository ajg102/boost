// packages/infra/stacks/SharedAlbStack.ts
import { CfnOutput, Stack, StackProps } from "aws-cdk-lib";
import { SecurityGroup, SubnetType, Vpc } from "aws-cdk-lib/aws-ec2";
import * as elbv2 from "aws-cdk-lib/aws-elasticloadbalancingv2";
import { Construct } from "constructs";

const PREFIX = "getboost";

export interface SharedAlbStackProps extends StackProps {}

/**
 * Shared ALB stack that creates a single Application Load Balancer
 * to be used across all stages (dev, stg, prod).
 * Each stage will create its own target group and attach to this ALB.
 */
export class SharedAlbStack extends Stack {
  public readonly loadBalancer: elbv2.ApplicationLoadBalancer;
  public readonly listener: elbv2.ApplicationListener;
  public readonly albSecurityGroup: SecurityGroup;

  constructor(scope: Construct, id: string, props?: SharedAlbStackProps) {
    super(scope, id, props);

    // ───────────────────────────────────────────────────────────────────────────
    // Shared VPC
    // ───────────────────────────────────────────────────────────────────────────
    const vpc = Vpc.fromLookup(this, "SharedVpc", { vpcName: "AppVpc" });

    // ───────────────────────────────────────────────────────────────────────────
    // ALB Security Group
    // ───────────────────────────────────────────────────────────────────────────
    this.albSecurityGroup = new SecurityGroup(this, "SharedAlbSg", {
      vpc,
      allowAllOutbound: true,
      description: "Shared ALB Security Group for all stages",
    });

    // ───────────────────────────────────────────────────────────────────────────
    // Application Load Balancer
    // ───────────────────────────────────────────────────────────────────────────
    this.loadBalancer = new elbv2.ApplicationLoadBalancer(this, "SharedAlb", {
      vpc,
      internetFacing: false, // Internal ALB, accessed via CloudFront
      securityGroup: this.albSecurityGroup,
      loadBalancerName: `${PREFIX}-web-alb`,
      vpcSubnets: {
        subnetType: SubnetType.PRIVATE_WITH_EGRESS,
      },
    });

    // ───────────────────────────────────────────────────────────────────────────
    // HTTP Listener
    // ───────────────────────────────────────────────────────────────────────────
    // Create an HTTP listener since CloudFront handles HTTPS termination
    // Add a default action for requests that don't match any host-header rules
    this.listener = this.loadBalancer.addListener("SharedAlbListener", {
      port: 80,
      protocol: elbv2.ApplicationProtocol.HTTP,
      defaultAction: elbv2.ListenerAction.fixedResponse(503, {
        contentType: "text/plain",
        messageBody: "No target group configured for this host",
      }),
    });

    // ───────────────────────────────────────────────────────────────────────────
    // Outputs
    // ───────────────────────────────────────────────────────────────────────────
    new CfnOutput(this, "SharedAlbArn", {
      value: this.loadBalancer.loadBalancerArn,
      exportName: "SharedAlbArn",
      description: "ARN of the shared Application Load Balancer",
    });

    new CfnOutput(this, "SharedAlbDnsName", {
      value: this.loadBalancer.loadBalancerDnsName,
      exportName: "SharedAlbDnsName",
      description: "DNS name of the shared Application Load Balancer",
    });

    new CfnOutput(this, "SharedAlbListenerArn", {
      value: this.listener.listenerArn,
      exportName: "SharedAlbListenerArn",
      description: "ARN of the shared ALB listener",
    });

    new CfnOutput(this, "SharedAlbSecurityGroupId", {
      value: this.albSecurityGroup.securityGroupId,
      exportName: "SharedAlbSecurityGroupId",
      description: "Security Group ID of the shared ALB",
    });
  }
}

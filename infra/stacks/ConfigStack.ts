import * as cdk from "aws-cdk-lib";
import * as ssm from "aws-cdk-lib/aws-ssm";
import { Construct } from "constructs";

const PREFIX = "getboost";

function ssmPath(stage: "dev" | "stg" | "prod", suffix: string) {
  return `/${PREFIX}/${stage}/${suffix}`;
}

export class ConfigParams extends Construct {
  readonly pgPasswordParam: ssm.IStringParameter;
  readonly jwtSecretParam: ssm.IStringParameter;
  readonly authSecretParam: ssm.IStringParameter;

  constructor(scope: Construct, id: string, stage: "dev" | "stg" | "prod") {
    super(scope, id);

    // Values are provided at deploy-time via CfnParameters (NoEcho)
    const pgPassword = new cdk.CfnParameter(this, `PgPasswordValue-${stage}`, {
      type: "String",
      noEcho: true,
      description: `Postgres password (${stage})`,
    });
    pgPassword.overrideLogicalId(`PgPasswordValue-${stage}`);
    const jwtSecret = new cdk.CfnParameter(this, `JwtSecretValue-${stage}`, {
      type: "String",
      noEcho: true,
      description: `JWT secret (${stage})`,
    });
    jwtSecret.overrideLogicalId(`JwtSecretValue-${stage}`);
    const authSecret = new cdk.CfnParameter(this, `AuthSecretValue-${stage}`, {
      type: "String",
      noEcho: true,
      description: `NextAuth secret (${stage})`,
    });
    authSecret.overrideLogicalId(`AuthSecretValue-${stage}`);
    this.pgPasswordParam = new ssm.StringParameter(this, `PgPasswordParam-${stage}`, {
      parameterName: ssmPath(stage, "database/pg-password"),
      stringValue: pgPassword.valueAsString,
    });

    this.jwtSecretParam = new ssm.StringParameter(this, `JwtSecretParam-${stage}`, {
      parameterName: ssmPath(stage, "web/jwt-secret"),
      stringValue: jwtSecret.valueAsString,
    });

    this.authSecretParam = new ssm.StringParameter(this, `AuthSecretParam-${stage}`, {
      parameterName: ssmPath(stage, "web/auth-secret"),
      stringValue: authSecret.valueAsString,
    });
  }
}

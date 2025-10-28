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
    const pgPassword = new cdk.CfnParameter(this, `PgPasswordValue${stage.toUpperCase()}`, {
      type: "String",
      noEcho: true,
      description: `Postgres password (${stage})`,
    });
    pgPassword.overrideLogicalId(`PgPasswordValue${stage.toUpperCase()}`);
    const jwtSecret = new cdk.CfnParameter(this, `JwtSecretValue${stage.toUpperCase()}`, {
      type: "String",
      noEcho: true,
      description: `JWT secret (${stage})`,
    });
    jwtSecret.overrideLogicalId(`JwtSecretValue${stage.toUpperCase()}`);
    const authSecret = new cdk.CfnParameter(this, `AuthSecretValue${stage.toUpperCase()}`, {
      type: "String",
      noEcho: true,
      description: `NextAuth secret (${stage})`,
    });
    authSecret.overrideLogicalId(`AuthSecretValue${stage.toUpperCase()}`);
    this.pgPasswordParam = new ssm.StringParameter(this, `PgPasswordParam${stage.toUpperCase()}`, {
      parameterName: ssmPath(stage, "database/pg-password"),
      stringValue: pgPassword.valueAsString,
    });

    this.jwtSecretParam = new ssm.StringParameter(this, `JwtSecretParam${stage.toUpperCase()}`, {
      parameterName: ssmPath(stage, "web/jwt-secret"),
      stringValue: jwtSecret.valueAsString,
    });

    this.authSecretParam = new ssm.StringParameter(this, `AuthSecretParam${stage.toUpperCase()}`, {
      parameterName: ssmPath(stage, "web/auth-secret"),
      stringValue: authSecret.valueAsString,
    });
  }
}

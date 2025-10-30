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
  readonly resendApiKeyParam: ssm.IStringParameter;
  readonly nextServerActionsEncryptionKeyParam: ssm.IStringParameter;

  constructor(scope: Construct, id: string, stage: "dev" | "stg" | "prod") {
    super(scope, id);

    console.log("ConfigParams", process.env.NEXT_SERVER_ACTIONS_ENCRYPTION_KEY);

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

    const resendApiKey = new cdk.CfnParameter(this, `ResendApiKeyValue${stage.toUpperCase()}`, {
      type: "String",
      noEcho: true,
      description: `Resend API key (${stage})`,
    });
    resendApiKey.overrideLogicalId(`ResendApiKeyValue${stage.toUpperCase()}`);

    const nextServerActionsEncryptionKey = new cdk.CfnParameter(
      this,
      `NextServerActionsEncryptionKey${stage.toUpperCase()}`,
      {
        type: "String",
        noEcho: true,
        description: `Next server actions encryption key (${stage})`,
      }
    );
    nextServerActionsEncryptionKey.overrideLogicalId(
      `NextServerActionsEncryptionKey${stage.toUpperCase()}`
    );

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

    this.resendApiKeyParam = new ssm.StringParameter(
      this,
      `ResendApiKeyParam${stage.toUpperCase()}`,
      {
        parameterName: ssmPath(stage, "web/resend-api-key"),
        stringValue: resendApiKey.valueAsString,
      }
    );

    this.nextServerActionsEncryptionKeyParam = new ssm.StringParameter(
      this,
      `NextServerActionsEncryptionKeyParam${stage.toUpperCase()}`,
      {
        parameterName: ssmPath(stage, "web/next-server-actions-encryption-key"),
        stringValue: nextServerActionsEncryptionKey.valueAsString,
      }
    );
  }
}

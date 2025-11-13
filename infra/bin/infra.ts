#!/usr/bin/env node
import { App } from "aws-cdk-lib";
import "source-map-support/register";
// import { BastionStack } from "../stacks/BastionStack";
// import { DatabaseStack } from "../stacks/DbStack";
// import { RateLimitStack } from "../stacks/RateLimitStack";
// import { SharedAlbStack } from "../stacks/SharedAlbStack";
import { AlertingStack } from "../stacks/AlertingStack";
import { AppStack } from "../stacks/AppStack";
import { StepFunctionsStack } from "../stacks/StepFunctionsStack";

const app = new App();
const env = { account: "643067045673", region: "us-east-1" };
const stage = (app.node.tryGetContext("stage") ?? "dev") as "dev" | "stg" | "prod";

// Email is hardcoded in AlertingStack, no need for phone number

// Singleton instances (deploy once)
// new DatabaseStack(app, "DatabaseStack", { env });
// new BastionStack(app, "BastionStack", { env });
// new RateLimitStack(app, "RateLimitStack");
// new OpenFgaStack(app, "OpenFgaStack", {
//   env,
// });
// new SharedAlbStack(app, "SharedAlbStack", { env });

//Deploy alerting stack first (AppStack depends on it)
const alertingStackName = `AlertingStack-${stage.toUpperCase()}`;
new AlertingStack(app, alertingStackName, {
  stage,
  env,
});

const stackName = `AppStack-${stage.toUpperCase()}`;
new AppStack(app, stackName, { stage, env });

const stepFunctionsStackName = `StepFunctionsStack-${stage.toUpperCase()}`;
new StepFunctionsStack(app, stepFunctionsStackName, { stage });

import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { StartExecutionCommand } from "@aws-sdk/client-sfn";
import { fromIni } from "@aws-sdk/credential-provider-ini";
import { RETRY_MODES } from "@smithy/util-retry";
import { getS3Client } from "./s3";
import { getSfnClient } from "./sfn";

type BedrockModel =
  | "us.anthropic.claude-3-5-sonnet-20241022-v2:0"
  | "meta.llama3-1-70b-instruct-v1:0";

type AnthropicMessage = {
  role: "user" | "assistant";
  content: Array<{ type: "text"; text: string }>;
};

export class BedrockRouter {
  private client = new BedrockRuntimeClient({
    region: process.env.AWS_REGION || "us-east-1",
    retryMode: RETRY_MODES.ADAPTIVE,
    maxAttempts: 3,
    ...(process.env.AWS_PROFILE
      ? { credentials: fromIni({ profile: process.env.AWS_PROFILE }) }
      : {}),
  });
  private models: Record<string, BedrockModel> = {
    planner:
      (process.env.BEDROCK_PLANNER_MODEL as BedrockModel) ??
      "us.anthropic.claude-3-5-sonnet-20241022-v2:0",
    compressor:
      (process.env.BEDROCK_COMPRESSOR_MODEL as BedrockModel) ?? "meta.llama3-1-70b-instruct-v1:0",
  };

  async jsonComplete({
    system,
    messages,
    task = "planner",
    temperature = 0.15,
    maxTokens = 8000,
  }: {
    system: string;
    messages: AnthropicMessage[];
    task?: keyof BedrockRouter["models"];
    temperature?: number;
    maxTokens?: number;
  }) {
    const modelId = this.models[task];
    const payload = {
      anthropic_version: "bedrock-2023-05-31",
      system, // string
      messages, // array of {role, content:[{type:"text",text}]}
      temperature, // number
      max_tokens: maxTokens, // number (not "max_output_tokens")
      // NOTE: DO NOT include response_format here; Bedrock rejects it
    };
    const res = await this.client.send(
      new InvokeModelCommand({
        modelId,
        contentType: "application/json",
        accept: "application/json",
        body: Buffer.from(JSON.stringify(payload)),
      })
    );
    const body = JSON.parse(new TextDecoder().decode(res.body));
    // Bedrock Anthropic returns either "output_text" or a content array
    const text: string =
      body?.output_text ??
      body?.content
        ?.map((c: any) => c?.text)
        .filter(Boolean)
        .join("") ??
      "";

    // Force JSON contract at our boundary
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      // If the model leaked non-JSON, surface a clear error for logging
      throw new Error(
        `Bedrock Anthropic returned non-JSON. First 200 chars:\n${text.slice(0, 200)}`
      );
    }
    return parsed;
  }

  async asyncScore({
    system,
    messages,
    task = "planner",
    temperature = 0.15,
    maxTokens = 8000,
    journeyId,
  }: {
    system: string;
    messages: AnthropicMessage[];
    task?: keyof BedrockRouter["models"];
    temperature?: number;
    maxTokens?: number;
    journeyId: string;
  }) {
    const bucketName = process.env.ASSETS_BUCKET_NAME;
    if (!bucketName) {
      throw new Error("ASSETS_BUCKET_NAME environment variable is required but not set");
    }

    const modelId = this.models[task];
    const payload = {
      anthropic_version: "bedrock-2023-05-31",
      system, // string
      messages, // array of {role, content:[{type:"text",text}]}
      temperature, // number
      max_tokens: maxTokens, // number (not "max_output_tokens")
      // NOTE: DO NOT include response_format here; Bedrock rejects it
    };
    const s3Client = getS3Client();
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: `journeys/${journeyId}/input-score.json`,
      Body: JSON.stringify(payload),
      ContentType: "application/json",
    });
    await s3Client.send(command);

    const sfnClient = getSfnClient();
    const executionName = `${journeyId}-${Date.now()}`;
    const region = process.env.AWS_REGION || "us-east-1";
    const accountId = process.env.AWS_ACCOUNT_ID || "643067045673";
    const stage = process.env.STAGE === "prod" ? "prod" : "stg";
    await sfnClient.send(
      new StartExecutionCommand({
        stateMachineArn: `arn:aws:states:${region}:${accountId}:stateMachine:boost-bedrock-invoke-sfn-${stage}`,
        name: executionName,
        input: JSON.stringify({
          journeyId,
          modelId,
          contentType: "application/json",
          accept: "application/json",
          s3InputUri: `s3://${bucketName}/journeys/${journeyId}/input-score.json`,
          s3OutputUri: `s3://${bucketName}/journeys/${journeyId}/output-score.json`,
        }),
      })
    );

    return { success: true };
  }
}

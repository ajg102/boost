import { z } from "zod";

const baseSchema = z.object({
  STAGE: z.string().default("dev"),
  RESEND_API_KEY: z.string().optional(),
  SCHEDULED_DATA_BUCKET_NAME: z.string().min(1, "Missing SCHEDULED_DATA_BUCKET_NAME"),
  AWS_REGION: z.string().default("us-east-1"),
});

export type BaseConfig = ReturnType<typeof getBaseConfig>;

export function getBaseConfig() {
  try {
    const parsed = baseSchema.parse(process.env);

    return {
      stage: parsed.STAGE,
      resendApiKey: parsed.RESEND_API_KEY ?? "",
      bucketName: parsed.SCHEDULED_DATA_BUCKET_NAME,
      region: parsed.AWS_REGION,
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes("parse")) {
      throw new Error(
        `Failed to parse environment configuration: ${error.message}. Ensure zod is properly bundled.`
      );
    }
    throw error;
  }
}

const snsSchema = baseSchema.extend({
  SNS_ALERT_TOPIC_ARN: z.string().min(1, "Missing SNS_ALERT_TOPIC_ARN"),
});

export function getSnsConfig() {
  try {
    const parsed = snsSchema.parse(process.env);
    const base = getBaseConfig();
    return {
      ...base,
      snsTopicArn: parsed.SNS_ALERT_TOPIC_ARN,
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes("parse")) {
      throw new Error(
        `Failed to parse SNS configuration: ${error.message}. Ensure zod is properly bundled.`
      );
    }
    throw error;
  }
}

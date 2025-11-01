import { z } from "zod";

const baseSchema = z.object({
  STAGE: z.string().default("dev"),
  RESEND_API_KEY: z.string().optional(),
  ADMIN_NOTIFICATION_EMAILS: z.string().optional(),
  SCHEDULED_DATA_BUCKET_NAME: z.string().min(1, "Missing SCHEDULED_DATA_BUCKET_NAME"),
  AWS_REGION: z.string().default("us-east-1"),
});

export type BaseConfig = ReturnType<typeof getBaseConfig>;

export function getBaseConfig() {
  const parsed = baseSchema.parse(process.env);
  const emails = parsed.ADMIN_NOTIFICATION_EMAILS
    ? parsed.ADMIN_NOTIFICATION_EMAILS.split(",")
        .map((email: string) => email.trim())
        .filter((email: string) => email.length > 0)
    : [];

  return {
    stage: parsed.STAGE,
    resendApiKey: parsed.RESEND_API_KEY ?? "",
    adminEmails: emails,
    bucketName: parsed.SCHEDULED_DATA_BUCKET_NAME,
    region: parsed.AWS_REGION,
  };
}

const snsSchema = baseSchema.extend({
  SNS_ALERT_TOPIC_ARN: z.string().min(1, "Missing SNS_ALERT_TOPIC_ARN"),
});

export function getSnsConfig() {
  const parsed = snsSchema.parse(process.env);
  const base = getBaseConfig();
  return {
    ...base,
    snsTopicArn: parsed.SNS_ALERT_TOPIC_ARN,
  };
}

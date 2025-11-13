import { z } from "zod";

// Only import dotenv in local development
if (process.env.NODE_ENV === "development" || process.env.APP_ENV === "local") {
  try {
    require("dotenv/config");
  } catch (error) {
    // dotenv might not be available in some deployment environments
    console.warn("dotenv not available:", error);
  }
}

// if (typeof window !== "undefined") {
//   throw new Error("appEnv should not be used in the browser");
// }

export const appEnv = z.object({
  STAGE: z.enum(["dev", "stg", "prod"]).default("dev"),
  PG_HOST: z.string().default("127.0.0.1"),
  PG_PORT: z.string().default("5432"),
  PG_USER: z.string().default("app"),
  PG_PASSWORD: z.string().default("app"),
  PG_DATABASE: z.string().default("boost"),
  NEXT_PUBLIC_APEX_DOMAIN: z.string().default("lvh.me"),
  APP_ENV: z.enum(["local", "production"]).default("production"),
  AWS_ENDPOINT_URL: z.string().default("http://localhost:4566"),
  AWS_REGION: z.string().default("us-east-1"),
  JWT_SECRET: z.string().default(""),
  AUTH_SECRET: z.string().default(""),
  GOOGLE_FONTS_API_KEY: z.string().default(""),
  EVENTS_QUEUE_URL: z.string().default(""),
  USE_LOCALSTACK: z.string().default("0"),
  GLOBAL_APP_DISABLED: z.string().default("false"),
  RESEND_API_KEY: z.string().default(""),
  DISABLE_ENGAGEMENT_NOTIFICATIONS: z.string().default("false"),
  ASSETS_BUCKET_NAME: z.string().default(""),
  SNS_ALERT_TOPIC_ARN: z.string().default(""),
  OPENFGA_API_URL: z.string().default("http://localhost:8080"),
  OPENFGA_STORE_ID: z.string().default("01K9QZNNJ27QS1169NP9DW576Y"),
  OPENFGA_AUTH_TOKEN: z.string().default(""),
});

export type AppEnv = z.infer<typeof appEnv>;

export const appEnvSchema = appEnv.parse(process.env);

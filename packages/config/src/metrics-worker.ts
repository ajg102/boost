import "dotenv/config";
import { z } from "zod";

export const metricsWorkerEnv = z.object({
  STAGE: z.enum(["dev", "stg", "prod"]).default("dev"),
  PG_HOST: z.string().default("127.0.0.1"),
  PG_PORT: z.string().default("5432"),
  PG_USER: z.string().default("app"),
  PG_PASSWORD: z.string().default("app"),
  PG_DATABASE: z.string().default("boost"),
  APP_ENV: z.enum(["local", "production"]).default("production"),
});

export type MetricsWorkerEnv = z.infer<typeof metricsWorkerEnv>;

export const getMetricsWorkerConfig = (): MetricsWorkerEnv => metricsWorkerEnv.parse(process.env);

import { z } from "zod";

export const submissionStatusSettingsSchema = z
  .object({
    default_status: z.string().optional().default("pending"),
  })
  .optional()
  .default({
    default_status: "pending",
  });

export const featureFlagsKeys: (keyof TenantFeatureFlagsSettings)[] = [
  "enable_submission_dashboard",
  "enable_detailed_scoring",
  "enable_resources",
] as const;

export const featureFlagsSchema = z
  .object({
    enable_submission_dashboard: z.boolean().optional().default(true),
    enable_detailed_scoring: z.boolean().optional().default(false),
    enable_resources: z.boolean().optional().default(false),
  })
  .optional()
  .default({
    enable_submission_dashboard: true,
    enable_detailed_scoring: false,
    enable_resources: false,
  });

export const tenantSettingsSchema = z.object({
  submission: submissionStatusSettingsSchema,
  feature_flags: featureFlagsSchema,
});

export const lockedFeatureFlagsKeys: (keyof TenantFeatureFlagsSettings)[] = [
  "enable_submission_dashboard",
  "enable_detailed_scoring",
] as const;

export type TenantSubmissionStatusSettings = z.infer<typeof submissionStatusSettingsSchema>;
export type TenantFeatureFlagsSettings = z.infer<typeof featureFlagsSchema>;
export type TenantSettings = z.infer<typeof tenantSettingsSchema>;

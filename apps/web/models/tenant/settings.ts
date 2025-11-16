import { z } from "zod";

const submissionStatusSettingsSchema = z
  .object({
    default_status: z.string().optional().default("pending"),
  })
  .optional()
  .default({
    default_status: "pending",
  });

const featureFlagsSchema = z
  .object({
    enable_submission_dashboard: z.boolean().optional().default(true),
  })
  .optional()
  .default({
    enable_submission_dashboard: true,
  });

export const tenantSettingsSchema = z.object({
  submission_status: submissionStatusSettingsSchema,
  feature_flags: featureFlagsSchema,
});

export type TenantSubmissionStatusSettings = z.infer<typeof submissionStatusSettingsSchema>;
export type TenantFeatureFlagsSettings = z.infer<typeof featureFlagsSchema>;
export type TenantSettings = z.infer<typeof tenantSettingsSchema>;

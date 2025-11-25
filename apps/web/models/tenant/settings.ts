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

// Loose schema for CRM credentials - allows flexible OAuth token structures
// Uses z.any() to accept any structure from OAuth providers
const crmCredentialsSchema = z.any().default({});

const crmProviderSchema = z
  .object({
    credentials: crmCredentialsSchema,
  })
  .catchall(z.unknown())
  .optional()
  .default(() => ({ credentials: {} }));

const crmSchema = z
  .object({
    monday: crmProviderSchema,
    // Add other CRM providers here as needed
    // salesforce: crmProviderSchema,
    // hubspot: crmProviderSchema,
  })
  .catchall(z.unknown())
  .optional()
  .default(() => ({ monday: { credentials: {} } }));

export const tenantSettingsSchema = z.object({
  submission_status: submissionStatusSettingsSchema,
  feature_flags: featureFlagsSchema,
  crm: crmSchema,
});

export type TenantSubmissionStatusSettings = z.infer<typeof submissionStatusSettingsSchema>;
export type TenantFeatureFlagsSettings = z.infer<typeof featureFlagsSchema>;
export type CrmCredentials = z.infer<typeof crmCredentialsSchema>;
export type CrmProvider = z.infer<typeof crmProviderSchema>;
export type CrmSettings = z.infer<typeof crmSchema>;
export type TenantSettings = z.infer<typeof tenantSettingsSchema>;

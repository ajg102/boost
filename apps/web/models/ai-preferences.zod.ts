import { z } from "zod";

// PII preferences schema
const piiSchema = z.object({
  strip_urls: z.boolean(),
  strip_emails: z.boolean(),
  strip_phones: z.boolean(),
});

// SSE preferences schema
const sseSchema = z.object({
  enabled: z.boolean(),
});

// Todos preferences schema
const todosSchema = z.object({
  default_due_days: z.number().nullable(),
});

// Guardrails preferences schema
const guardrailsSchema = z.object({
  forbidden_program_slugs: z.array(z.string()),
});

// Checkpoints preferences schema
const checkpointsSchema = z.object({
  default_target_days: z.number().nullable(),
});

// Model policy preferences schema
const modelPolicySchema = z.object({
  temperature: z.number().min(0).max(2),
  deterministic: z.boolean(),
});

// Recommendations preferences schema
const recommendationsSchema = z
  .object({
    max: z.number().min(1).max(20),
    min: z.number().min(1).max(20),
  })
  .refine((data) => data.min <= data.max, {
    message: "min must be less than or equal to max",
    path: ["min"],
  });

// Main AI preferences schema
export const aiPreferencesSchema = z.object({
  pii: piiSchema,
  sse: sseSchema,
  todos: todosSchema,
  guardrails: guardrailsSchema,
  checkpoints: checkpointsSchema,
  model_policy: modelPolicySchema,
  recommendations: recommendationsSchema,
  additional_context: z.string().default(""),
});

export type AiPreferences = z.infer<typeof aiPreferencesSchema>;
export type PiiPreferences = z.infer<typeof piiSchema>;
export type SsePreferences = z.infer<typeof sseSchema>;
export type TodosPreferences = z.infer<typeof todosSchema>;
export type GuardrailsPreferences = z.infer<typeof guardrailsSchema>;
export type CheckpointsPreferences = z.infer<typeof checkpointsSchema>;
export type ModelPolicyPreferences = z.infer<typeof modelPolicySchema>;
export type RecommendationsPreferences = z.infer<typeof recommendationsSchema>;

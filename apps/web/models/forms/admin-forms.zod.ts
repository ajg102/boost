import { formFieldType, formState } from "@boost/types";
import { formatQuestionKeyCanonical, QUESTION_KEY_TYPING_REGEX } from "lib/forms/question-key";
import { z } from "zod";

const questionKeyTypingSchema = z
  .string()
  .min(1, "Question key is required")
  .regex(QUESTION_KEY_TYPING_REGEX, "Question key must be a slug (letters, numbers, '-')");

export const formFieldSchema = z.object({
  id: z.uuid(),
  question_key: questionKeyTypingSchema,
  form_id: z.uuid(),
  position: z.number(),
  type: formFieldType,
  label: z.string(),
  placeholder: z.string().optional().nullable(),
  required: z.boolean().optional(),
  options: z.string().array().optional().nullable(),
  enable_other: z.boolean().optional(),
  step: z.number().optional().nullable(),
  min: z.number().optional().nullable(),
  max: z.number().optional().nullable(),
  accept: z.string().optional().nullable(),
  locale: z.string().optional(),
});

// Schema for form fields in save operations (matches SaveFormInput interface)
// Questions don't include form_id (it's set server-side)
// id can be a UUID (for existing fields) or a temporary string (for new fields)
const saveFormFieldSchema = z.object({
  id: z.union([z.uuid(), z.string()]).optional(),
  question_key: questionKeyTypingSchema,
  position: z.number().optional(),
  type: formFieldType,
  label: z.string(),
  placeholder: z.string().optional().nullable(),
  required: z.boolean().optional(),
  options: z.string().array().optional().nullable(),
  enable_other: z.boolean().optional(),
  step: z.number().optional().nullable(),
  min: z.number().optional().nullable(),
  max: z.number().optional().nullable(),
  accept: z.string().optional().nullable(),
  locale: z.string().optional(),
});

export const formSchema = z.object({
  id: z.string(),
  tenant_id: z.string(),
  slug: z.string(),
  title: z.string().min(1, "Title is required"),
  description: z.string().nullable(),
  version: z.number(),
  state: formState,
  schema_json: z.unknown(),
  created_at: z.date(),
  updated_at: z.date(),
  questions: z.array(formFieldSchema),
});

export const formBuilderSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string(),
  questions: z.array(formFieldSchema),
  completion_message_markdown: z.string().optional(),
});

/**
 * Adds zod refinement issues for empty or duplicate canonical question keys.
 *
 * Scans each question's `question_key`, canonicalizes it, and:
 * - Adds a custom issue at `["questions", i, "question_key"]` when canonicalization yields an empty string (message: "Question key must not end with '-' and cannot be empty").
 * - Adds a custom issue at `["questions", i, "question_key"]` for every question whose canonical key is duplicated (message: `Duplicate question key: <canonical>`).
 *
 * @param ctx - The zod refinement context to which validation issues are added.
 * @param questions - Array of objects containing a `question_key` string to validate for emptiness and canonical uniqueness.
 */
function addQuestionKeyIssues(ctx: z.RefinementCtx, questions: Array<{ question_key: string }>) {
  const byCanonical = new Map<string, number[]>();
  questions.forEach((q, idx) => {
    const canonical = formatQuestionKeyCanonical(q.question_key);
    if (!canonical) return;
    const existing = byCanonical.get(canonical) ?? [];
    existing.push(idx);
    byCanonical.set(canonical, existing);
  });

  // If canonicalization changes the key to empty, it will persist empty -> block.
  questions.forEach((q, idx) => {
    const canonical = formatQuestionKeyCanonical(q.question_key);
    if (!canonical) {
      ctx.addIssue({
        code: "custom",
        path: ["questions", idx, "question_key"],
        message: "Question key must not end with '-' and cannot be empty",
      });
    }
  });

  // Enforce uniqueness on canonical keys (so \"foo\" and \"foo-\" collide)
  for (const [canonical, indexes] of byCanonical.entries()) {
    if (indexes.length <= 1) continue;
    for (const idx of indexes) {
      ctx.addIssue({
        code: "custom",
        path: ["questions", idx, "question_key"],
        message: `Duplicate question key: ${canonical}`,
      });
    }
  }
}

export const formBuilderSchemaWithKeyChecks = formBuilderSchema.superRefine((val, ctx) => {
  addQuestionKeyIssues(ctx, val.questions);
});

// Common field validations shared between create and update schemas
const commonFormFields = {
  title: z.string().min(1, "Title is required"),
  description: z.string().nullable().optional(),
  questions: z.array(saveFormFieldSchema),
  breakingChange: z.boolean().optional(),
};

// Schema for creating new forms - requires slug, formId should not be present
const createFormSchema = z.object({
  tenantId: z.uuid(),
  slug: z.string().min(1, "Slug is required"),
  ...commonFormFields,
});

// Schema for updating existing forms - requires formId, makes slug optional
const updateFormSchema = z.object({
  tenantId: z.uuid(),
  formId: z.uuid(),
  slug: z.string().min(1, "Slug is required").optional(),
  ...commonFormFields,
});

// Union schema that handles both create and update operations
// Using z.union() instead of z.discriminatedUnion() because formId can be missing/undefined
// Order matters: updateFormSchema must come first since it's more specific (requires formId to be a string)
export const saveFormSchema = z.union([updateFormSchema, createFormSchema]);

export const saveFormSchemaWithKeyChecks = saveFormSchema.superRefine((val, ctx) => {
  addQuestionKeyIssues(ctx, val.questions);
});

export const publishFormSchema = z.object({
  tenantId: z.string(),
  formId: z.string(),
});

export const listFormsSchema = z.object({
  tenantId: z.string(),
});

export const programSchema = z.object({
  id: z.string(),
  tenant_id: z.string(),
  name: z.string().min(1, "Name is required"),
  summary: z.string(),
  agent_config_json: z.unknown(),
  is_active: z.boolean(),
  // New metadata fields
  cost: z.string().optional(),
  tags: z.array(z.string()).optional(),
  duration: z.string().optional(),
  location: z.string().optional(),
  deadlines: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format")).optional(),
  eligibility: z.string().optional(),
  program_url: z.url().optional().or(z.literal("")),
  application_url: z.url().optional().or(z.literal("")),
});

export type FormFieldSchema = z.infer<typeof formFieldSchema>;
export type FormSchema = z.infer<typeof formSchema>;
export type FormBuilderSchema = z.infer<typeof formBuilderSchema>;
export type SaveFormSchema = z.infer<typeof saveFormSchema>;
export type PublishFormSchema = z.infer<typeof publishFormSchema>;
export type ListFormsSchema = z.infer<typeof listFormsSchema>;
export type ProgramSchema = z.infer<typeof programSchema>;

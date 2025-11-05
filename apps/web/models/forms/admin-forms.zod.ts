import { formFieldType, formState } from "@boost/types";
import { z } from "zod";

export const formFieldSchema = z.object({
  id: z.string(),
  form_id: z.string(),
  position: z.number(),
  type: formFieldType,
  label: z.string().min(1, "Label is required"),
  placeholder: z.string().nullable(),
  required: z.boolean(),
  options: z.array(z.string()).nullable(),
  created_at: z.date(),
  updated_at: z.date(),
  question_key: z.string(),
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
});

// Common field validations shared between create and update schemas
const commonFormFields = {
  title: z.string().min(1, "Title is required"),
  description: z.string(),
  questions: z.array(formFieldSchema),
  breakingChange: z.boolean(),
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

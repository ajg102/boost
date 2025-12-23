import { formFieldType } from "@boost/types";
import { z } from "zod";

/**
 * Schema for a single form field in the default form schema_json
 */
export const defaultFormFieldSchema = z.object({
  type: formFieldType,
  label: z.string(),
  options: z.array(z.string()).nullable(),
  position: z.number(),
  required: z.boolean(),
  placeholder: z.string().nullable(),
  question_key: z.string(),
}).loose();

/**
 * Schema for the default form schema_json array
 * This validates the structure of the INTAKE array in the migration
 */
export const defaultFormSchema = z.array(defaultFormFieldSchema);

export type DefaultFormFieldSchema = z.infer<typeof defaultFormFieldSchema>;
export type DefaultFormSchema = z.infer<typeof defaultFormSchema>;

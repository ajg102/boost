import { z } from "zod";

export const mappingSchema = z.object({
  id: z.string().min(1, "Field is required"),
  sourceFieldKey: z.string(), // The key of the field in the source system
  targetFieldId: z.string().optional(), // The id of the field in the target system
  targetFieldDataType: z.string().optional(), // The data type of the field in the target system
  valueSource: z.union([
    z.object({
      type: z.literal("form_field"),
      key: z.string().min(1, "Field is required"),
    }),
    z.object({
      type: z.literal("static"),
      value: z.string().min(1, "Value is required"),
    }),
    z.object({
      type: z.literal("template"),
      template: z.string().min(1, "Template is required"),
    }),
  ]),
});

// Schema for form validation
export const integrationConfigurationSchema = z.object({
  name: z.string().min(1, "Integration name is required"),
  triggerEvent: z.string().default("Form Submission").optional(),
  formId: z.string().min(1, "Please select a form"),
  connectionId: z.string().min(1, "Please select a connection"),
  targetId: z.string().min(1, "Please select a target"),
  mappings: z.array(mappingSchema),
});

export type IntegrationConfigurationFormData = z.infer<typeof integrationConfigurationSchema>;

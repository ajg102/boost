import { z } from "zod";

// TODO - remove duplicate schema from web/models/tenant/integrations.zod.ts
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

export type MappingType = z.infer<typeof mappingSchema>;

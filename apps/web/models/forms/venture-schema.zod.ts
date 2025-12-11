import { z } from "zod";

export const ventureSchema = z.object({
  name: z.string().min(1, "Name is required").describe("The name of the venture"),
  description: z.string().nullable().optional().describe("The description of the venture"),
  website_url: z.string().nullable().optional().describe("The website URL of the venture"),
  industry: z.string().nullable().optional().describe("The industry of the venture"),
  industry_category: z
    .string()
    .nullable()
    .optional()
    .describe("The industry category of the venture"),
  business_type: z.string().nullable().optional().describe("The business type of the venture"),
  company_stage: z.string().nullable().optional().describe("The company stage of the venture"),
  company_size: z.string().nullable().optional().describe("The company size of the venture"),
  revenue_range: z.string().nullable().optional().describe("The revenue range of the venture"),
  funding_stage: z.string().nullable().optional().describe("The funding stage of the venture"),
  funding_amount_range: z
    .string()
    .nullable()
    .optional()
    .describe("The funding amount range of the venture"),
  country_code: z.string().nullable().optional().describe("The country code of the venture"),
  region_code: z.string().nullable().optional().describe("The region code of the venture"),
  city: z.string().nullable().optional().describe("The city of the venture"),
  revenue_model: z.string().nullable().optional().describe("The revenue model of the venture"),
  customer_count_range_min: z
    .number()
    .nullable()
    .optional()
    .describe("The customer count range min of the venture"),
  customer_count_range_max: z
    .number()
    .nullable()
    .optional()
    .describe("The customer count range max of the venture"),
  has_traction: z
    .boolean()
    .nullable()
    .optional()
    .describe("Whether the venture has traction")
    .default(false),
  traction_description: z
    .string()
    .nullable()
    .optional()
    .describe("The traction description of the venture"),
  founded_year: z.string().nullable().optional().describe("The founded year of the venture"),
});

export type VentureFormSchema = z.infer<typeof ventureSchema>;

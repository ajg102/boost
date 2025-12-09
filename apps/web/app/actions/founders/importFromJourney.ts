"use server";

import { createAmazonBedrock } from "@ai-sdk/amazon-bedrock";
import { fromIni } from "@aws-sdk/credential-provider-ini";
import { fromContainerMetadata } from "@aws-sdk/credential-providers";
import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { generateObject } from "ai";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { z } from "zod";

const schema = z.object({
  answers: z.record(z.string(), z.any()),
  tenantId: z.string(),
});

const ventureSchema = z.object({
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

export async function importFromJourney(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(async () => {
    if (!session) {
      return AppError.unauthorized("Unauthorized");
    }
    const { answers, tenantId } = schema.parse(input);

    const db = knex();
    const dao = initDao(db);
    const tenant = await dao.tenant.getTenantById(tenantId);
    if (!tenant) {
      return AppError.notFound("Tenant not found");
    }

    const openfga = new OpenFgaDao();
    const canEdit = await openfga.check({
      user: user(session.user.id),
      relation: "editor",
      object: obj("tenant", tenant.id),
    });
    if (!canEdit) {
      return AppError.forbidden("You do not have permission to import from a journey");
    }

    const credentials = process.env.AWS_PROFILE
      ? fromIni({ profile: process.env.AWS_PROFILE })
      : fromContainerMetadata();

    const bedrock = createAmazonBedrock({
      region: process.env.AWS_REGION || "us-east-1",
      credentialProvider: credentials,
    });

    const data = await generateObject({
      model: bedrock("us.anthropic.claude-3-5-sonnet-20241022-v2:0"),
      schema: ventureSchema,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Map the form submission data to venture fields. Only include fields where you have high confidence in the mapping.
IMPORTANT:
- Only map fields where the form data clearly matches the venture field
- If you're uncertain about a mapping, omit that field
- Use the exact data from the form answers - don't guess or infer
- For required fields (like "name"), use the most relevant value from the form data


Form Submission Data:
${JSON.stringify(answers, null, 2)}`,
            },
          ],
        },
      ],
    });
    return data.object;
  });
}

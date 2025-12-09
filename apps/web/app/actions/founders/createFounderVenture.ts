"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import type { FounderVentureInitializer } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  founderProfileId: z.string(),
  venture: z.object({
    name: z.string(),
    description: z.string().nullable().optional(),
    website_url: z.string().nullable().optional(),
    industry: z.string().nullable().optional(),
    industry_category: z.string().nullable().optional(),
    business_type: z.string().nullable().optional(),
    company_stage: z.string().nullable().optional(),
    company_size: z.string().nullable().optional(),
    revenue_range: z.string().nullable().optional(),
    funding_stage: z.string().nullable().optional(),
    funding_amount_range: z.string().nullable().optional(),
    country_code: z.string().nullable().optional(),
    region_code: z.string().nullable().optional(),
    city: z.string().nullable().optional(),
    revenue_model: z.string().nullable().optional(),
    customer_count_range_min: z.number().nullable().optional(),
    customer_count_range_max: z.number().nullable().optional(),
    has_traction: z.boolean().nullable().optional(),
    traction_description: z.string().nullable().optional(),
    founded_year: z.date().nullable().optional(),
  }),
});

export async function createFounderVenture(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, founderProfileId, venture } = schema.parse(input);
      if (!session) {
        return AppError.unauthorized("Unauthorized");
      }

      const db = knex();
      const dao = initDao(db);
      const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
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
        return AppError.unauthorized("You do not have permission to create ventures");
      }

      // Verify founder profile exists and belongs to tenant
      const profile = await db("founder_profile")
        .where("id", founderProfileId)
        .where("tenant_id", tenant.id)
        .first();

      if (!profile) {
        return AppError.notFound("Founder profile not found");
      }

      const initializer: FounderVentureInitializer = {
        tenant_id: tenant.id,
        founder_id: founderProfileId as any,
        name: venture.name,
        description: venture.description ?? null,
        website_url: venture.website_url ?? null,
        industry: venture.industry ?? null,
        industry_category: venture.industry_category ?? null,
        business_type: venture.business_type ?? null,
        company_stage: venture.company_stage ?? null,
        company_size: venture.company_size ?? null,
        revenue_range: venture.revenue_range ?? null,
        funding_stage: venture.funding_stage ?? null,
        funding_amount_range: venture.funding_amount_range ?? null,
        country_code: venture.country_code ?? null,
        region_code: venture.region_code ?? null,
        city: venture.city ?? null,
        revenue_model: venture.revenue_model ?? null,
        customer_count_range_min: venture.customer_count_range_min ?? null,
        customer_count_range_max: venture.customer_count_range_max ?? null,
        has_traction: venture.has_traction ?? null,
        traction_description: venture.traction_description ?? null,
        founded_year: venture.founded_year ?? null,
      };

      const [newVenture] = await db("founder_venture").insert(initializer).returning("*");

      revalidatePath(`/t/${tenantSlug}/dashboard/users/${profile.user_id}`);

      return { venture: newVenture };
    },
    {
      params: input,
      metricName: "action.founders.createVenture",
      session,
    }
  );
}

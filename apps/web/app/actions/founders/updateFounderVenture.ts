"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import type { FounderVentureMutator } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  ventureId: z.string(),
  updates: z.object({
    name: z.string().optional(),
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

export async function updateFounderVenture(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, ventureId, updates } = schema.parse(input);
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
        return AppError.unauthorized("You do not have permission to update ventures");
      }

      const venture = await db("founder_venture")
        .where("id", ventureId)
        .where("tenant_id", tenant.id)
        .first();

      if (!venture) {
        return AppError.notFound("Venture not found");
      }

      const mutator: FounderVentureMutator = {
        ...updates,
        updated_at: new Date(),
      };

      await db("founder_venture").where("id", ventureId).update(mutator);

      // Fetch updated venture to return
      const updatedVenture = await db("founder_venture").where("id", ventureId).first();

      const profile = await db("founder_profile").where("id", venture.founder_id).first();

      if (profile) {
        revalidatePath(`/t/${tenantSlug}/dashboard/users/${profile.user_id}`);
      }

      return { success: true, venture: updatedVenture };
    },
    {
      params: input,
      metricName: "action.founders.updateVenture",
      session,
    }
  );
}

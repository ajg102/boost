"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import type { FounderProfileMutator } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  profileId: z.string(),
  updates: z.object({
    gender: z.string().nullable().optional(),
    ethnicity: z.string().nullable().optional(),
    education: z.string().nullable().optional(),
    country_code: z.string().nullable().optional(),
    region_code: z.string().nullable().optional(),
    city: z.string().nullable().optional(),
    zip_code: z.string().nullable().optional(),
    address: z.string().nullable().optional(),
    phone_number: z.string().nullable().optional(),
    date_of_birth: z.date().nullable().optional(),
  }),
});

export async function updateFounderProfile(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, profileId, updates } = schema.parse(input);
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
        return AppError.unauthorized("You do not have permission to update founder profiles");
      }

      const profile = await db("founder_profile")
        .where("id", profileId)
        .where("tenant_id", tenant.id)
        .first();

      if (!profile) {
        return AppError.notFound("Founder profile not found");
      }

      const mutator: FounderProfileMutator = {
        ...updates,
        updated_at: new Date(),
      };

      await db("founder_profile").where("id", profileId).update(mutator);

      revalidatePath(`/t/${tenantSlug}/dashboard/users/${profile.user_id}`);

      return { success: true };
    },
    {
      params: input,
      metricName: "action.founders.updateProfile",
      session,
    }
  );
}

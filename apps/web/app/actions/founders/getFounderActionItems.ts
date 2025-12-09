"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import type { FounderActionItem } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  founderProfileId: z.string(),
});

export async function getFounderActionItems(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, founderProfileId } = schema.parse(input);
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
      const canView = await openfga.check({
        user: user(session.user.id),
        relation: "viewer",
        object: obj("tenant", tenant.id),
      });
      if (!canView) {
        return AppError.unauthorized("Unauthorized");
      }

      // Verify founder profile exists and belongs to tenant
      const profile = await db("founder_profile")
        .where("id", founderProfileId)
        .where("tenant_id", tenant.id)
        .first();

      if (!profile) {
        return AppError.notFound("Founder profile not found");
      }

      const actionItems = await db<FounderActionItem>("founder_action_item")
        .where("founder_profile_id", founderProfileId)
        .where("tenant_id", tenant.id)
        .orderBy("priority", "desc")
        .orderBy("created_at", "desc");

      return { actionItems };
    },
    {
      params: input,
      metricName: "action.founders.getActionItems",
      session,
    }
  );
}

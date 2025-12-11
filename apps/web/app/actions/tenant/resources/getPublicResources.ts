"use server";

import { initDao, knex, TenantResource } from "@boost/db";
import { AppError, safeAction } from "models/error";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
});

/**
 * Gets all public resources for a tenant.
 * No authentication required - this is for public-facing pages.
 */
export async function getPublicResources(input: z.infer<typeof schema>) {
  return safeAction(
    async () => {
      const { tenantSlug } = schema.parse(input);

      const db = knex();
      const dao = initDao(db);
      const tenant = await dao.tenant.getTenantBySlug(tenantSlug);

      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      // Only get public, non-archived resources
      const resources = await db<TenantResource>("tenant_resource")
        .where("tenant_id", tenant.id)
        .where("is_public", true)
        .where("is_archived", false)
        .orderBy("is_featured", "desc") // Featured resources first
        .orderBy("created_at", "desc");

      return { resources };
    },
    {
      params: input,
      metricName: "action.tenant.resources.getPublic",
    }
  );
}

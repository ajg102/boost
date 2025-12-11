"use server";

import { initDao, knex, TenantResource } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  includeArchived: z.boolean().optional().default(false),
});

/**
 * Gets all resources for a tenant.
 * Requires viewer permissions on the tenant.
 */
export async function getResources(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, includeArchived } = schema.parse(input);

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

      let query = db<TenantResource>("tenant_resource")
        .where("tenant_id", tenant.id)
        .orderBy("created_at", "desc");

      if (!includeArchived) {
        query = query.where("is_archived", false);
      }

      const resources = await query;

      return { resources };
    },
    {
      params: input,
      metricName: "action.tenant.resources.get",
      session,
    }
  );
}

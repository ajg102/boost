"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import type { TenantResource, UserId } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  resourceId: z.string(),
});

/**
 * Deletes a tenant resource.
 * Requires editor permissions on the tenant.
 */
export async function deleteResource(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, resourceId } = schema.parse(input);

      if (!session) {
        return AppError.unauthorized("Unauthorized");
      }

      const db = knex();
      const dao = initDao(db);
      const tenant = await dao.tenant.getTenantBySlug(tenantSlug);

      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      // Verify resource exists and belongs to tenant
      const existingResource = await db("tenant_resource")
        .where("id", resourceId)
        .where("tenant_id", tenant.id)
        .first();

      if (!existingResource) {
        return AppError.notFound("Resource not found");
      }

      const openfga = new OpenFgaDao();
      const isEditor = await openfga.check({
        user: user(session.user.id),
        relation: "editor",
        object: obj("tenant", tenant.id),
      });

      if (!isEditor) {
        return AppError.unauthorized("Unauthorized - editor access required");
      }

      await db<TenantResource>("tenant_resource")
        .update({
          is_archived: true,
          updated_by_user_id: session.user.id as UserId,
          updated_at: new Date(),
        })
        .where("id", resourceId);

      revalidatePath(`/t/${tenantSlug}/dashboard/resources`);

      return { success: true };
    },
    {
      params: input,
      metricName: "action.tenant.resources.delete",
      session,
    }
  );
}

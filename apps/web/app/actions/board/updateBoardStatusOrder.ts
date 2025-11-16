"use server";

import { initDao, knex, TenantFormSubmissionStatus } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  statusOrders: z.array(
    z.object({
      statusId: z.uuid(),
      sort_order: z.number(),
    })
  ),
});

/**
 * Updates the sort order of multiple board statuses for a tenant.
 *
 * @param input - Object containing `tenantSlug` and `statusOrders` array with `statusId` and `sort_order`
 * @returns Success object
 */
export async function updateBoardStatusOrder(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, statusOrders } = schema.parse(input);

      if (!session) {
        return AppError.unauthorized("Unauthorized");
      }

      const db = knex();
      const dao = initDao(db);

      const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      // Check editor permissions
      const openfga = new OpenFgaDao();
      const canEdit = await openfga.check({
        user: user(session.user.id),
        relation: "editor",
        object: obj("tenant", tenant.id),
      });
      if (!canEdit) {
        return AppError.unauthorized("You do not have permission to reorder statuses");
      }

      // Verify all statuses exist and belong to tenant
      const statusIds = statusOrders.map((so) => so.statusId);
      const existingStatuses = await db<TenantFormSubmissionStatus>("tenant_form_submission_status")
        .where("tenant_id", tenant.id)
        .whereIn("id", statusIds)
        .where("is_active", true)
        .whereNull("archived_at")
        .select("id");

      if (existingStatuses.length !== statusIds.length) {
        return AppError.badRequest("One or more statuses not found");
      }

      // Update sort orders in a transaction
      await db.transaction(async (trx) => {
        for (const { statusId, sort_order } of statusOrders) {
          await trx<TenantFormSubmissionStatus>("tenant_form_submission_status")
            .where("id", statusId)
            .where("tenant_id", tenant.id)
            .update({
              sort_order,
              updated_at: new Date(),
            });
        }
      });

      return { success: true };
    },
    {
      params: input,
      metricName: "action.board.updateStatusOrder",
      session,
    }
  );
}

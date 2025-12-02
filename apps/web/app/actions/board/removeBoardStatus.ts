"use server";

import { initDao, knex, TenantFormSubmissionStatus } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  statusId: z.uuid(),
});

/**
 * Removes (archives) a board status for a tenant.
 *
 * The status is soft-deleted by setting `archived_at` and `is_active` to false.
 * The operation will fail if the status is currently being used by any form submissions.
 *
 * @param input - Object containing `tenantSlug` and `statusId`
 * @returns Success object
 */
export async function removeBoardStatus(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, statusId } = schema.parse(input);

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
        return AppError.unauthorized("You do not have permission to remove statuses");
      }

      // Verify status exists and belongs to tenant
      const status = await db<TenantFormSubmissionStatus>("tenant_form_submission_status")
        .where("id", statusId)
        .where("tenant_id", tenant.id)
        .where("is_active", true)
        .whereNull("archived_at")
        .first();

      if (!status) {
        return AppError.notFound("Status not found");
      }

      // Check if status is being used by any form submissions
      const submissionsUsingStatus = await db("form_submission_status_current")
        .where("tenant_id", tenant.id)
        .where("status", status.status)
        .count("* as count")
        .first();

      const count = Number(submissionsUsingStatus?.count ?? 0);
      if (count > 0) {
        return AppError.badRequest(
          `Cannot remove status "${
            status.label
          }" because it is currently being used by ${count} form submission${
            count === 1 ? "" : "s"
          }.`,
          {
            safeMessage: `Cannot remove status "${
              status.label
            }" because it is currently being used by ${count} form submission${
              count === 1 ? "" : "s"
            }.`,
          }
        );
      }

      // Archive the status (soft delete)
      const now = new Date();
      await db<TenantFormSubmissionStatus>("tenant_form_submission_status")
        .where("id", statusId)
        .update({
          is_active: false,
          archived_at: now,
          updated_at: now,
        });

      return { success: true };
    },
    {
      params: input,
      metricName: "action.board.removeStatus",
      session,
    }
  );
}

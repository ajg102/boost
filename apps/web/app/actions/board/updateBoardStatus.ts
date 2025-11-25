"use server";

import { initDao, knex, TenantFormSubmissionStatus } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  statusId: z.uuid(),
  label: z.string().min(1, "Label is required"),
  description: z.string().optional().nullable(),
  base_color: z.string().default("gray"),
});

/**
 * Updates a board status for a tenant.
 *
 * Updates the label, description, and base_color fields. The status code cannot be changed.
 *
 * @param input - Object containing `tenantSlug`, `statusId`, `label`, optional `description`, and `base_color`
 * @returns The updated status object
 */
export async function updateBoardStatus(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, statusId, label, description, base_color } = schema.parse(input);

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
        return AppError.unauthorized("You do not have permission to edit statuses");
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

      // Update the status
      const [updatedStatus] = await db<TenantFormSubmissionStatus>("tenant_form_submission_status")
        .where("id", statusId)
        .update({
          label: label.trim(),
          description: description?.trim() || null,
          base_color: base_color,
          updated_at: new Date(),
        })
        .returning("*");

      return updatedStatus;
    },
    {
      params: input,
      metricName: "action.board.updateStatus",
      session,
    }
  );
}

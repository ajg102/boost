"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";

const schema = z.object({
  tenantId: z.string(),
  formSubmissionId: z.string(),
  status: z.string(),
});

/**
 * Updates the status of a form submission.
 * Creates a new status record and invalidates the previous one.
 *
 * @param input - Object containing `tenantId`, `formSubmissionId`, and `status`
 * @returns Success object
 */
export async function updateSubmissionStatus(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantId, formSubmissionId, status } = schema.parse(input);

      if (!session) {
        return AppError.unauthorized("Unauthorized");
      }

      const db = knex();
      const dao = initDao(db);

      const tenant = await dao.tenant.getTenantById(tenantId);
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
        return AppError.unauthorized("You do not have permission to edit submissions");
      }

      // Verify form submission exists and belongs to tenant
      const formSubmission = await db("form_submission")
        .where("id", formSubmissionId)
        .where("tenant_id", tenantId)
        .first();

      if (!formSubmission) {
        return AppError.notFound("Form submission not found");
      }

      // Verify status exists for tenant
      const tenantStatus = await db("tenant_form_submission_status")
        .where("tenant_id", tenantId)
        .where("status", status)
        .where("is_active", true)
        .whereNull("archived_at")
        .first();

      if (!tenantStatus) {
        return AppError.badRequest("Invalid status");
      }

      // Update status within a transaction
      await db.transaction(async (trx) => {
        const now = new Date();

        // Invalidate current status
        await trx("form_submission_status")
          .where("form_submission_id", formSubmissionId)
          .whereNull("valid_to")
          .update({ valid_to: now });

        // Create new status record
        await trx("form_submission_status").insert({
          form_submission_id: formSubmissionId,
          status: status,
          performed_by_user_id: session.user.id,
          performed_at: now,
          valid_from: now,
          valid_to: null,
        });
      });

      // Revalidate the submission details page
      revalidatePath(`/t/${tenant.slug}/dashboard/submission/${formSubmissionId}`);

      // Invalidate history cache
      revalidateTag(`history-${formSubmissionId}`);
      revalidateTag(`history-tenant-${tenantId}`);

      return { success: true };
    },
    {
      params: input,
      metricName: "action.submissions.updateStatus",
      session,
    }
  );
}

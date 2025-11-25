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
  contentJson: z.any(),
  plainText: z.string(),
  attachments: z
    .array(
      z.object({
        s3Key: z.string(),
        md5Hash: z.string(),
        name: z.string(),
        mime: z.string(),
        size: z.number(),
      })
    )
    .default([]),
});

/**
 * Creates a comment on a form submission.
 *
 * @param input - Object containing comment data
 * @returns Success object with comment ID
 */
export async function createComment(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantId, formSubmissionId, contentJson, plainText, attachments } =
        schema.parse(input);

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
        return AppError.unauthorized("You do not have permission to create comments");
      }

      // Verify form submission exists and belongs to tenant
      const formSubmission = await db("form_submission")
        .where("id", formSubmissionId)
        .where("tenant_id", tenantId)
        .first();

      if (!formSubmission) {
        return AppError.notFound("Form submission not found");
      }

      // Validate that plain text or attachments exist
      if (!plainText.trim() && attachments.length === 0) {
        return AppError.badRequest("Comment must have content or attachments");
      }

      // Validate attachment count
      if (attachments.length > 5) {
        return AppError.badRequest("Maximum 5 attachments allowed per comment");
      }

      // Insert comment
      // Use knex.raw() to ensure JSON fields are properly serialized
      const [comment] = await db("submission_comment")
        .insert({
          form_submission_id: formSubmissionId,
          tenant_id: tenantId,
          created_by_user_id: session.user.id,
          content_json: db.raw("?::jsonb", [JSON.stringify(contentJson ?? {})]),
          plain_text: plainText,
          mentions_json: db.raw("?::jsonb", [JSON.stringify([])]),
          attachments_json: db.raw("?::jsonb", [JSON.stringify(attachments ?? [])]),
          created_at: db.fn.now(),
          updated_at: db.fn.now(),
        })
        .returning("id");

      // Revalidate the submission details page
      revalidatePath(`/t/${tenant.slug}/dashboard/submission/${formSubmissionId}`);

      // Invalidate comments cache
      revalidateTag(`comments-${formSubmissionId}`);
      revalidateTag(`comments-tenant-${tenantId}`);

      // Invalidate history cache
      revalidateTag(`history-${formSubmissionId}`);
      revalidateTag(`history-tenant-${tenantId}`);

      return { success: true, commentId: comment.id };
    },
    {
      params: input,
      metricName: "action.submissions.createComment",
      session,
    }
  );
}

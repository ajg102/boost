"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { unstable_cache } from "next/cache";
import { z } from "zod";

const schema = z.object({
  tenantId: z.string(),
  formSubmissionId: z.string(),
});

export interface CommentData {
  id: string;
  form_submission_id: string;
  tenant_id: string;
  created_by_user_id: string;
  created_by_user_name: string | null;
  created_by_user_email: string | null;
  content_json: any;
  plain_text: string;
  mentions_json: Array<{ id: string; label: string }>;
  attachments_json: Array<{
    s3Key: string;
    md5Hash: string;
    name: string;
    mime: string;
    size: number;
  }>;
  parent_comment_id: string | null;
  root_comment_id: string | null;
  depth: number | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Fetches comments for a form submission.
 *
 * @param input - Object containing `tenantId` and `formSubmissionId`
 * @returns Array of comment data
 */
export async function getComments(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantId, formSubmissionId } = schema.parse(input);

      if (!session) {
        return AppError.unauthorized("Unauthorized");
      }

      const db = knex();
      const dao = initDao(db);

      const tenant = await dao.tenant.getTenantById(tenantId);
      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      // Check viewer permissions
      const openfga = new OpenFgaDao();
      const canView = await openfga.check({
        user: user(session.user.id),
        relation: "viewer",
        object: obj("tenant", tenant.id),
      });
      if (!canView) {
        return AppError.unauthorized("Unauthorized");
      }

      // Verify form submission exists and belongs to tenant
      const formSubmission = await db("form_submission")
        .where("id", formSubmissionId)
        .where("tenant_id", tenantId)
        .first();

      if (!formSubmission) {
        return AppError.notFound("Form submission not found");
      }

      // Fetch comments with user information (cached with tag for invalidation)
      const cacheKey = `comments-${formSubmissionId}-${tenantId}`;
      const getCachedComments = unstable_cache(
        async () => {
          return await db("submission_comment")
            .select(
              "submission_comment.*",
              "user.name as created_by_user_name",
              "user.email as created_by_user_email"
            )
            .leftJoin("user", "submission_comment.created_by_user_id", "user.id")
            .where("submission_comment.form_submission_id", formSubmissionId)
            .where("submission_comment.tenant_id", tenantId)
            .orderBy("submission_comment.created_at", "desc");
        },
        [cacheKey],
        {
          tags: [`comments-${formSubmissionId}`, `comments-tenant-${tenantId}`],
          revalidate: 60, // Revalidate every 60 seconds as fallback
        }
      );

      const comments = await getCachedComments();

      return comments.map((comment) => ({
        id: comment.id,
        form_submission_id: comment.form_submission_id,
        tenant_id: comment.tenant_id,
        created_by_user_id: comment.created_by_user_id,
        created_by_user_name: comment.created_by_user_name,
        created_by_user_email: comment.created_by_user_email,
        content_json: comment.content_json,
        plain_text: comment.plain_text,
        mentions_json: comment.mentions_json || [],
        attachments_json: comment.attachments_json || [],
        parent_comment_id: comment.parent_comment_id,
        root_comment_id: comment.root_comment_id,
        depth: comment.depth,
        created_at: comment.created_at,
        updated_at: comment.updated_at,
      })) as CommentData[];
    },
    {
      params: input,
      metricName: "action.submissions.getComments",
      session,
    }
  );
}

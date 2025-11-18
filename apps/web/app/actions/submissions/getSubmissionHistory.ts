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

export interface HistoryItem {
  id: string;
  type: "status_change" | "comment";
  timestamp: Date;
  user: {
    id: string;
    name: string | null;
    email: string | null;
  };
  message: string;
  // Additional data for status changes
  statusChange?: {
    fromStatus: string | null;
    fromStatusLabel: string | null;
    toStatus: string;
    toStatusLabel: string;
  };
  // Additional data for comments (not currently used but kept for future extensibility)
  comment?: Record<string, never>;
}

/**
 * Fetches unified history for a form submission, combining status changes and comments.
 * Results are sorted by timestamp (most recent first).
 *
 * @param input - Object containing `tenantId` and `formSubmissionId`
 * @returns Array of history items sorted chronologically (most recent first)
 */
export async function getSubmissionHistory(input: z.infer<typeof schema>) {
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

      // Fetch status changes and comments with user information (cached)
      const cacheKey = `history-${formSubmissionId}-${tenantId}`;
      const getCachedHistory = unstable_cache(
        async () => {
          // Fetch all data in parallel for better performance
          const [statusChanges, comments, tenantStatuses] = await Promise.all([
            // Fetch all status changes for this submission, ordered by performed_at
            db("form_submission_status")
              .select(
                "form_submission_status.id",
                "form_submission_status.status",
                "form_submission_status.performed_by_user_id",
                "form_submission_status.performed_at",
                "user.name as performed_by_user_name",
                "user.email as performed_by_user_email"
              )
              .leftJoin("user", "form_submission_status.performed_by_user_id", "user.id")
              .where("form_submission_status.form_submission_id", formSubmissionId)
              .orderBy("form_submission_status.performed_at", "asc"),

            // Fetch all comments for this submission (only fetch what we need)
            db("submission_comment")
              .select(
                "submission_comment.id",
                "submission_comment.created_by_user_id",
                "submission_comment.created_at",
                "user.name as created_by_user_name",
                "user.email as created_by_user_email"
              )
              .leftJoin("user", "submission_comment.created_by_user_id", "user.id")
              .where("submission_comment.form_submission_id", formSubmissionId)
              .where("submission_comment.tenant_id", tenantId)
              .orderBy("submission_comment.created_at", "asc"),

            // Get tenant status labels for formatting
            db("tenant_form_submission_status")
              .where("tenant_id", tenantId)
              .where("is_active", true)
              .whereNull("archived_at")
              .select("status", "label"),
          ]);

          const statusLabelMap = new Map(tenantStatuses.map((s) => [s.status, s.label]));

          // Build history items from status changes
          const historyItems: HistoryItem[] = [];

          // Process status changes - need to determine previous status
          for (let i = 0; i < statusChanges.length; i++) {
            const statusChange = statusChanges[i];
            const previousStatusChange = i > 0 ? statusChanges[i - 1] : null;

            const fromStatus = previousStatusChange?.status || null;
            const toStatus = statusChange.status;

            const fromStatusLabel = fromStatus
              ? statusLabelMap.get(fromStatus) || fromStatus
              : null;
            const toStatusLabel = statusLabelMap.get(toStatus) || toStatus;

            const message = fromStatus
              ? `Updated status from ${fromStatusLabel} to ${toStatusLabel}`
              : `Set status to ${toStatusLabel}`;

            historyItems.push({
              id: `status-${statusChange.id}`,
              type: "status_change",
              timestamp: new Date(statusChange.performed_at),
              user: {
                id: statusChange.performed_by_user_id,
                name: statusChange.performed_by_user_name,
                email: statusChange.performed_by_user_email,
              },
              message,
              statusChange: {
                fromStatus,
                fromStatusLabel,
                toStatus,
                toStatusLabel,
              },
            });
          }

          // Process comments
          for (const comment of comments) {
            historyItems.push({
              id: `comment-${comment.id}`,
              type: "comment",
              timestamp: new Date(comment.created_at),
              user: {
                id: comment.created_by_user_id,
                name: comment.created_by_user_name,
                email: comment.created_by_user_email,
              },
              message: "Commented on submission",
              comment: {},
            });
          }

          // Sort by timestamp (most recent first)
          historyItems.sort((a, b) => {
            return b.timestamp.getTime() - a.timestamp.getTime();
          });

          return historyItems;
        },
        [cacheKey],
        {
          tags: [`history-${formSubmissionId}`, `history-tenant-${tenantId}`],
          revalidate: 60, // Revalidate every 60 seconds as fallback
        }
      );

      const history = await getCachedHistory();

      return history;
    },
    {
      params: input,
      metricName: "action.submissions.getHistory",
      session,
    }
  );
}

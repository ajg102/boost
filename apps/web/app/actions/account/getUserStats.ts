import { initDao, knex } from "@boost/db";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { z } from "zod";

const schema = z.object({});

export interface UserSubmissionStats {
  totalSubmissions: number;
  completedSubmissions: number;
  averageCompletionTime: number | null; // in minutes
  submissions: Array<{
    id: string;
    tenantSlug: string;
    tenantDisplayName: string;
    formTitle: string;
    formSlug: string;
    status: "active" | "completed" | "abandoned";
    startedAt: Date;
    completedAt: Date | null;
    completionTimeMinutes: number | null;
  }>;
}

/**
 * Compute submission statistics and recent session details for the authenticated user.
 *
 * Authenticates the current user, retrieves their journey sessions joined with tenant and form data,
 * and produces totals, average completion time in minutes (or `null` if none), and an array of per-submission records.
 *
 * @returns A `UserSubmissionStats` object containing:
 * - `totalSubmissions`: total number of sessions for the user
 * - `completedSubmissions`: number of sessions with status `"completed"`
 * - `averageCompletionTime`: average completion time in minutes for completed sessions, or `null` if there are none
 * - `submissions`: an array of submission records with fields `id`, `tenantSlug`, `tenantDisplayName`, `formTitle`, `formSlug`, `status`, `startedAt`, `completedAt`, and `completionTimeMinutes`
 */
export async function getUserStats(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      if (!session?.user?.id) {
        return AppError.unauthorized("No session found");
      }

      const db = knex();
      const dao = initDao(db);

      // Get all journey sessions for the user with related data
      const sessions = await db("journey_session")
        .join("tenant", "journey_session.tenant_id", "tenant.id")
        .join("form", "journey_session.entry_form_id", "form.id")
        .where("journey_session.user_id", session.user.id)
        .select(
          "journey_session.id",
          "journey_session.status",
          "journey_session.started_at",
          "journey_session.completed_at",
          "tenant.slug as tenant_slug",
          "tenant.display_name as tenant_display_name",
          "form.title as form_title",
          "form.slug as form_slug"
        )
        .orderBy("journey_session.started_at", "desc");

      // Calculate stats
      const totalSubmissions = sessions.length;
      const completedSubmissions = sessions.filter((s) => s.status === "completed").length;

      // Calculate average completion time for completed sessions
      const completedSessions = sessions.filter((s) => s.status === "completed" && s.completed_at);
      const totalCompletionTime = completedSessions.reduce((sum, session) => {
        const startTime = new Date(session.started_at).getTime();
        const endTime = new Date(session.completed_at).getTime();
        return sum + (endTime - startTime);
      }, 0);

      const averageCompletionTime =
        completedSessions.length > 0
          ? Math.round(totalCompletionTime / completedSessions.length / (1000 * 60)) // Convert to minutes
          : null;

      // Format submissions data
      const submissions = sessions.map((session) => {
        const completionTimeMinutes = session.completed_at
          ? Math.round(
              (new Date(session.completed_at).getTime() - new Date(session.started_at).getTime()) /
                (1000 * 60)
            )
          : null;

        return {
          id: session.id,
          tenantSlug: session.tenant_slug,
          tenantDisplayName: session.tenant_display_name,
          formTitle: session.form_title,
          formSlug: session.form_slug,
          status: session.status,
          startedAt: session.started_at,
          completedAt: session.completed_at,
          completionTimeMinutes,
        };
      });

      return {
        totalSubmissions,
        completedSubmissions,
        averageCompletionTime,
        submissions,
      } as UserSubmissionStats;
    },
    {
      params: input,
      metricName: "action.account.getUserStats",
      session,
    }
  );
}

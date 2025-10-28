import { knex } from "@boost/db";
import { JourneySession } from "@boost/types";

export interface CompletedJourneySession {
  id: string;
  tenant_id: string;
  user_id: string;
  entry_form_id: string;
  status: "completed";
  attrs_json: any;
  started_at: Date;
  completed_at: Date;
  user_name: string | null;
  user_email: string | null;
  tenant_slug: string;
  tenant_display_name: string;
}

export interface JourneySessionsFilters {
  tenantId: string;
  limit: number;
  startDate: string;
  endDate: string;
}

/**
 * Retrieve completed journey sessions within the given date range, optionally limited to a specific tenant.
 *
 * @param filters - Filter options:
 *   - `tenantId`: specific tenant id or the string `"all"` to include all tenants
 *   - `limit`: maximum number of sessions to return
 *   - `startDate`: inclusive lower bound for `completed_at` (ISO 8601 string)
 *   - `endDate`: inclusive upper bound for `completed_at` (ISO 8601 string)
 * @returns An array of `CompletedJourneySession` objects ordered by `completed_at` descending.
 */
export async function getCompletedJourneySessions(
  filters: JourneySessionsFilters
): Promise<CompletedJourneySession[]> {
  const db = knex();

  let query = db<JourneySession>("journey_session")
    .select([
      "journey_session.id",
      "journey_session.tenant_id",
      "journey_session.user_id",
      "journey_session.entry_form_id",
      "journey_session.status",
      "journey_session.attrs_json",
      "journey_session.started_at",
      "journey_session.completed_at",
      "user.name as user_name",
      "user.email as user_email",
      "tenant.slug as tenant_slug",
      "tenant.display_name as tenant_display_name",
    ])
    .join("user", "journey_session.user_id", "user.id")
    .join("tenant", "journey_session.tenant_id", "tenant.id")
    .where("journey_session.status", "completed")
    .where("journey_session.completed_at", ">=", filters.startDate)
    .where("journey_session.completed_at", "<=", filters.endDate)
    .orderBy("journey_session.completed_at", "desc")
    .limit(filters.limit);

  // Filter by tenant if not "all"
  if (filters.tenantId !== "all") {
    query = query.where("journey_session.tenant_id", filters.tenantId);
  }

  return await query;
}

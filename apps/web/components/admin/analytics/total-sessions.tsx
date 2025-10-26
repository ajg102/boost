import { knex } from "@boost/db";
import { Users } from "lucide-react";
import StatsCard from "./stats-card";

/**
 * Render a StatsCard displaying the total number of sessions, optionally filtered by tenant and date range.
 *
 * @param startDate - If provided, include sessions with `started_at` greater than or equal to this date.
 * @param endDate - If provided, include sessions with `started_at` strictly less than this date.
 * @param tenantId - If provided, include only sessions belonging to this tenant ID.
 * @returns A StatsCard React element showing the counted sessions value.
 */
async function AdminTotalSessions({
  startDate,
  endDate,
  tenantId,
}: {
  startDate: Date | null;
  endDate: Date | null;
  tenantId: string | null;
}) {
  const db = knex();
  const result = await db("journeys_session")
    .count()
    .join("user_session", "journeys_session.user_session_id", "user_session.id")
    .where((qb) => {
      if (tenantId) {
        qb.where("user_session.tenant_id", tenantId);
      }
    })
    .where((qb) => {
      if (startDate) {
        qb.where("journeys_session.started_at", ">=", startDate);
      }
    })
    .where((qb) => {
      if (endDate) {
        qb.where("journeys_session.started_at", "<", endDate);
      }
    })
    .first();

  return (
    <StatsCard
      title="Total Sessions"
      value={result?.count}
      icon={<Users className="h-4 w-4 text-muted-foreground" />}
    />
  );
}

export default AdminTotalSessions;
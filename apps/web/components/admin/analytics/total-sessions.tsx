import { getDb } from "db";
import { Users } from "lucide-react";
import StatsCard from "./stats-card";

async function AdminTotalSessions({
  startDate,
  endDate,
  tenantId,
}: {
  startDate: Date | null;
  endDate: Date | null;
  tenantId: string | null;
}) {
  const db = await getDb();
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

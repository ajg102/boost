import { getDb } from "db";
import { CheckCircle } from "lucide-react";
import StatsCard from "./stats-card";

async function CompletedSessionsRate({
  startDate,
  endDate,
  tenantId,
}: {
  startDate: Date | null;
  endDate: Date | null;
  tenantId: string | null;
}) {
  console.log(startDate, endDate);
  const db = await getDb();
  const { rows } = await db.raw(
    `SELECT
  COALESCE(
    100.0 * COUNT(*) FILTER (WHERE js.status = 'completed' AND js.user_session_id IS NOT NULL)
    / NULLIF(COUNT(*) FILTER (WHERE js.user_session_id IS NOT NULL), 0),
    0
  )::numeric(5,2) AS pct_completed
FROM journeys_session_snapshot_v js
LEFT JOIN user_session us ON js.user_session_id = us.id
WHERE (:startDate::timestamptz IS NULL OR js.started_at >= $1)
  AND (:endDate::timestamptz IS NULL OR js.started_at <  $2)
  AND (:tenantId::uuid IS NULL OR us.tenant_id = $3)
        `,
    {
      startDate,
      endDate,
      tenantId,
    }
  );

  const percentCompleted = rows[0]?.pct_completed ? `${rows[0]?.pct_completed}%` : "0%";

  return (
    <StatsCard
      title="Completion Rate"
      value={percentCompleted}
      icon={<CheckCircle className="h-4 w-4 text-muted-foreground" />}
    />
  );
}

export default CompletedSessionsRate;

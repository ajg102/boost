import { knex } from "@boost/db";
import { Clock } from "lucide-react";
import StatsCard from "./stats-card";

/**
 * Render a StatsCard that displays the average journey completion time, optionally scoped by date range and tenant.
 *
 * Filters the source data by `startDate` (inclusive), `endDate` (exclusive), and `tenantId` when those values are provided.
 *
 * @param startDate - Inclusive lower bound for journey completion time; pass `null` to omit this filter
 * @param endDate - Exclusive upper bound for journey completion time; pass `null` to omit this filter
 * @param tenantId - Tenant UUID to scope the calculation; pass `null` to include all tenants
 * @returns The JSX element for a StatsCard showing the formatted average completion duration or "N/A" if no data is available
 */
async function AverageCompletionTime({
  startDate,
  endDate,
  tenantId,
}: {
  startDate: Date | null;
  endDate: Date | null;
  tenantId: string | null;
}) {
  const db = knex();
  const { rows } = await db.raw(
    `
        SELECT AVG(js.completed_at - js.started_at) as avg_completion_time
        FROM journeys_session_snapshot_v js
        LEFT JOIN user_session us ON js.user_session_id = us.id
        WHERE js.status = 'completed'
        AND js.user_session_id IS NOT NULL
        AND (:startDate::timestamptz IS NULL OR js.completed_at >= $1)
        AND (:endDate::timestamptz IS NULL OR js.completed_at < $2)
        AND (:tenantId::uuid IS NULL OR us.tenant_id = $3)
        `,
    {
      startDate,
      endDate,
      tenantId,
    }
  );

  // returns a Postgres interval {days: 0, hours: 0, minutes: 0, seconds: 0, milliseconds: 0}
  const avgCompletionTime = rows[0]?.avg_completion_time;

  const formatDuration = (completionTime: any) => {
    if (!completionTime) return "N/A";
    let formattedDuration = "";
    const days = completionTime.days;
    const hours = completionTime.hours;
    const minutes = completionTime.minutes;
    const seconds = completionTime.seconds;
    if (days > 0) {
      formattedDuration += `${days}d `;
    }
    if (hours > 0) {
      formattedDuration += `${hours}h `;
    }
    if (minutes > 0) {
      formattedDuration += `${minutes}m `;
    }
    if (seconds > 0) {
      formattedDuration += `${seconds}s `;
    }
    return formattedDuration;
  };
  return (
    <StatsCard
      title="Average Completion Time"
      value={formatDuration(avgCompletionTime)}
      icon={<Clock className="h-4 w-4 text-muted-foreground" />}
    />
  );
}

export default AverageCompletionTime;
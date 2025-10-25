import { DateRange, getFormDailyKpis } from "services/analytics/getTenantMetrics";
import StatsCard from "./stat-card";

export async function KPIs(props: { tenantId: string; formId: string; range: DateRange }) {
  const rows = await getFormDailyKpis(props.tenantId, props.formId, props.range);

  let started = 0,
    completed = 0,
    abandoned = 0,
    answers = 0;
  const p50s: number[] = [];

  for (const r of rows) {
    started += Number(r.sessions_started) || 0;
    completed += Number(r.sessions_completed) || 0;
    abandoned += Number(r.sessions_abandoned) || 0;
    answers += Number(r.answers_count) || 0;
    if (r.p50_duration_sec != null) p50s.push(Number(r.p50_duration_sec));
  }

  const completionRate = started ? (completed / started) * 100 : 0;
  const abandonmentRate = started ? (abandoned / started) * 100 : 0;
  const p50DurationMinutes = p50s.length
    ? Math.round(p50s.sort((a, b) => a - b)[Math.floor(p50s.length / 2)] / 60)
    : undefined;

  const data = {
    started,
    completed,
    abandoned,
    answers,
    completionRate,
    abandonmentRate,
    p50DurationMinutes,
  };
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <StatsCard title="Sessions Started" value={data.started} />
      <StatsCard title="Completion Rate" value={`${data.completionRate.toFixed(1)}%`} />
      <StatsCard title="Abandonment Rate" value={`${data.abandonmentRate.toFixed(1)}%`} />
      <StatsCard
        title="Answers Submitted"
        value={data.answers}
        subtitle={
          data.p50DurationMinutes != null ? `P50: ${data.p50DurationMinutes} min` : undefined
        }
      />
    </div>
  );
}

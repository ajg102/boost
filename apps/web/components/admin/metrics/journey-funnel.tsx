// Server component: fetch small daily rows
import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "components/ui/table";
import { getJourneyFunnelDaily, type DateRange } from "services/analytics/getTenantMetrics";

export async function JourneyFunnel(props: { tenantId: string; formId: string; range: DateRange }) {
  const rows = await getJourneyFunnelDaily(props.tenantId, props.formId, props.range);
  const normalized = rows.map((r: any) => ({
    day: String(r.day),
    sessions_started: Number(r.sessions_started) || 0,
    sessions_completed: Number(r.sessions_completed) || 0,
    sessions_abandoned: Number(r.sessions_abandoned) || 0,
    steps_json: Array.isArray(r.steps_json) ? r.steps_json : null,
  }));

  return (
    <Card className="rounded-2xl shadow-sm">
      <CardHeader className="py-3">
        <CardTitle className="text-base">Journey Funnel (Daily)</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {normalized.length === 0 ? (
          <div className="text-sm text-muted-foreground">No funnel data in range.</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Day</TableHead>
                  <TableHead className="text-right">Started</TableHead>
                  <TableHead className="text-right">Completed</TableHead>
                  <TableHead className="text-right">Abandoned</TableHead>
                  <TableHead>Steps</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {normalized.map((r) => (
                  <TableRow key={r.day}>
                    <TableCell className="whitespace-nowrap">{r.day}</TableCell>
                    <TableCell className="text-right">{r.sessions_started}</TableCell>
                    <TableCell className="text-right">{r.sessions_completed}</TableCell>
                    <TableCell className="text-right">{r.sessions_abandoned}</TableCell>
                    <TableCell className="max-w-[420px]">
                      {r.steps_json
                        ? r.steps_json.map((s: any) => `S${s.step}:${s.sessions}`).join(" · ")
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

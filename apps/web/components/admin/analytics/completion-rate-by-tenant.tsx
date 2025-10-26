import { knex } from "@boost/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { Progress } from "components/ui/progress";

/**
 * Render a card showing intake form completion rates grouped by tenant.
 *
 * @param startDate - Inclusive lower bound to filter session start times; pass `null` to omit this filter.
 * @param endDate - Exclusive upper bound to filter session start times; pass `null` to omit this filter.
 * @param tenantId - UUID of a tenant to restrict results to a single tenant; pass `null` to show top tenants.
 * @returns A Card element listing each tenant's display name, its completion percentage for the intake form, and a progress bar visualizing that percentage.
 */
async function CompletionRateByTenant({
  startDate,
  endDate,
  tenantId,
}: {
  startDate: Date | null;
  endDate: Date | null;
  tenantId: string | null;
}) {
  const db = knex();
  // hard code intake form
  const { rows } = await db.raw(
    `
    SELECT
        t.display_name,
        f.slug AS form_slug,
        COALESCE(
            100.0 * COUNT(*) FILTER (WHERE js.status = 'completed')
            / NULLIF(COUNT(*), 0),
            0
        )::numeric(5,2) AS pct_completed
    FROM tenant t
     JOIN form f ON f.tenant_id = t.id AND f.slug = 'intake'
    LEFT JOIN journeys_session js ON f.id = js.entry_form_id
    JOIN user_session us ON js.user_session_id = us.id
    WHERE (:startDate::timestamptz IS NULL OR js.started_at >= $1 OR js.started_at IS NULL)
      AND (:endDate::timestamptz IS NULL OR js.started_at < $2 OR js.started_at IS NULL)
      AND (:tenantId::uuid IS NULL OR us.tenant_id = $3)
    GROUP BY t.display_name, f.slug
    ORDER BY pct_completed DESC, t.display_name, f.slug
    LIMIT 10;
        `,
    {
      startDate,
      endDate,
      tenantId,
    }
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Completion Rate by Tenant</CardTitle>
        <CardDescription>
          The completion rate of the intake form by tenant. <br />
          {!tenantId && "Showing top 10 tenants."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {rows.map((row: { display_name: string; form_slug: string; pct_completed: number }) => (
          <div key={row.display_name}>
            <div className="text-md font-medium flex items-center justify-between   ">
              <span>{row.display_name}</span>
              <span className="text-sm text-muted-foreground">{row.pct_completed}%</span>
            </div>
            <Progress value={row.pct_completed} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default CompletionRateByTenant;
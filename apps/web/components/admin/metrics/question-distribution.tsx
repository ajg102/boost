import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";
import { Progress } from "components/ui/progress";
import { Separator } from "components/ui/separator";
import { getDb } from "db";
import { DateRange, getQuestionChoiceDaily } from "services/analytics/getTenantMetrics";

export type OptionSummary = { key: string | null; label: string; count: number };
export type FieldSummary = {
  fieldId: string;
  label: string;
  questionKey: string;
  options: OptionSummary[];
};

export async function QuestionDistributions(props: {
  tenantId: string;
  formId: string;
  range: DateRange;
}) {
  const db = await getDb();

  const fields = await db("form_field")
    .select(["id", "label", "type", "question_key"])
    .where({ form_id: props.formId })
    .whereIn("type", ["radio", "select", "checkbox"])
    .orderBy("position", "asc");

  // fetch per-field in parallel; each returns a small set
  const summaries: FieldSummary[] = await Promise.all(
    fields.map(async (f: any) => {
      const rows = await getQuestionChoiceDaily(props.tenantId, props.formId, f.id, props.range);
      const byOption = new Map<string, { label: string; count: number }>();
      for (const r of rows) {
        const k = r.option_key ?? "_";
        const current = byOption.get(k) ?? { label: r.option_label ?? "—", count: 0 };
        current.count += Number(r.count) || 0;
        byOption.set(k, current);
      }
      return {
        fieldId: String(f.id),
        label: String(f.label),
        questionKey: String(f.question_key),
        options: [...byOption.entries()].map(([k, v]) => ({
          key: k === "_" ? null : k,
          label: v.label,
          count: v.count,
        })),
      };
    })
  );

  if (summaries.length === 0) {
    return (
      <Card className="rounded-2xl shadow-sm">
        <CardHeader className="py-3">
          <CardTitle className="text-base">Question Distributions</CardTitle>
        </CardHeader>
        <CardContent className="pt-0 text-sm text-muted-foreground">
          No selectable fields.
        </CardContent>
      </Card>
    );
  }
  return (
    <div className="space-y-6">
      {summaries.map((f) => {
        const total = f.options.reduce((a, o) => a + o.count, 0) || 1;
        return (
          <Card key={f.fieldId} className="rounded-2xl shadow-sm">
            <CardHeader className="py-3">
              <CardTitle className="text-base">{f.label}</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-3">
                {f.options
                  .sort((a, b) => b.count - a.count)
                  .map((o) => {
                    const pct = (o.count / total) * 100;
                    return (
                      <div key={o.key ?? "_"} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">{o.label}</span>
                          <span className="font-medium">
                            {o.count}{" "}
                            <span className="text-xs text-muted-foreground ml-1">
                              ({pct.toFixed(1)}%)
                            </span>
                          </span>
                        </div>
                        <Progress value={pct} />
                      </div>
                    );
                  })}
              </div>
              <Separator className="my-4" />
              <div className="text-xs text-muted-foreground">
                Question key: <code className="bg-muted px-1 py-0.5 rounded">{f.questionKey}</code>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

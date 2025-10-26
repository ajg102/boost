import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";

/**
 * Render a compact statistic card showing a title, main value, and optional subtitle.
 *
 * @param title - Heading displayed in the card header.
 * @param value - Primary content shown prominently as the statistic.
 * @param subtitle - Optional secondary text displayed beneath the value.
 * @returns The card element containing the title, value, and optional subtitle.
 */
export default function StatCard({
  title,
  value,
  subtitle,
}: {
  title: string;
  value: React.ReactNode;
  subtitle?: string;
}) {
  return (
    <Card className="rounded-2xl shadow-sm">
      <CardHeader className="py-3">
        <CardTitle className="text-sm text-muted-foreground font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="text-2xl font-semibold">{value}</div>
        {subtitle && <div className="text-xs text-muted-foreground mt-1">{subtitle}</div>}
      </CardContent>
    </Card>
  );
}
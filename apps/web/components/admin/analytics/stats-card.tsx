import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";
import { Skeleton } from "components/ui/skeleton";
import React from "react";

/**
 * Render a statistics card showing a title, an icon, and a value.
 *
 * @param title - Heading text shown on the left side of the card header
 * @param value - Value shown in the card body; if `undefined` nothing is rendered in the value area
 * @param icon - React node displayed on the right side of the card header
 * @returns A JSX element representing the rendered stats card
 */
function StatsCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string | number | undefined;
  icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle>{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
      </CardContent>
    </Card>
  );
}

/**
 * Renders a card-shaped skeleton placeholder matching the layout of the StatsCard component.
 *
 * @returns A JSX element containing skeleton blocks for the header (title and icon) and the value area.
 */
function StatsSkeleton() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-4" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-8 w-16" />
      </CardContent>
    </Card>
  );
}

export default StatsCard;
export { StatsSkeleton };
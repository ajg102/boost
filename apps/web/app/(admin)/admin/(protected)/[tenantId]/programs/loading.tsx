"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { Skeleton } from "components/ui/skeleton";

/**
 * Render a loading placeholder UI for the programs list.
 *
 * @returns A React element containing a Card titled "Programs" with a description and a responsive grid of six `Skeleton` placeholders.
 */
export default function AdminProgramsLoading() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Programs</CardTitle>
        <CardDescription>Select a program to get started</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="w-full h-10" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
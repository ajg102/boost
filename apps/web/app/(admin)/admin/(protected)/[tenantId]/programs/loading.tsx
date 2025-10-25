"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { Skeleton } from "components/ui/skeleton";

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

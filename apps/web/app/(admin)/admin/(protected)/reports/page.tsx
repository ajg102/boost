"use client";

import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { ArrowRight, BarChart3 } from "lucide-react";
import Link from "next/link";

const AdminReportsPage = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
        <p className="text-muted-foreground">Analytics and insights across all tenants</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Journey Analytics
          </CardTitle>
          <CardDescription>
            Search and download generated journey PDFs across all tenants and users.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-2">
                Search through completed journeys and download their generated PDF reports for
                analysis and record keeping.
              </p>
            </div>
            <Button asChild className="flex items-center gap-2">
              <Link href="/admin/reports/journeys">
                View Journeys Report
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Scoring Analytics
          </CardTitle>
          <CardDescription>
            Search and download generated scoring results across all journeys.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-2">
                Search through completed journeys and download their generated scoring results for
                analysis and record keeping. Use the scoring results to improve your journey
                planning and execution.
              </p>
            </div>
            <Button asChild className="flex items-center gap-2">
              <Link href="/admin/reports/scoring">
                View Scoring Report
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminReportsPage;

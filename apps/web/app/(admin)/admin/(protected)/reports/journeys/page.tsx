import { JourneyFilters } from "components/admin/reports/journey-filters";
import { JourneysTable } from "components/admin/reports/journeys-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import {
  CompletedJourneySession,
  getCompletedJourneySessions,
  JourneySessionsFilters,
} from "lib/journey-sessions";
import { BarChart3, Building2, Clock, Users } from "lucide-react";

interface AdminJourneysPageProps {
  searchParams: Promise<{
    tId?: string;
    limit?: string;
    from?: string;
    to?: string;
  }>;
}

const AdminJourneysPage = async ({ searchParams }: AdminJourneysPageProps) => {
  const params = await searchParams;

  const filters: JourneySessionsFilters = {
    tenantId: params.tId || "all",
    limit: parseInt(params.limit || "50"),
    startDate: params.from || "2025-01-01",
    endDate: params.to || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  };

  const journeys = await getCompletedJourneySessions(filters);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Journey Reports</h1>
          <p className="text-muted-foreground">Search and download generated journey PDFs</p>
        </div>
      </div>

      {/* Filters */}
      <JourneyFilters currentFilters={filters} />

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Journeys</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{journeys.length}</div>
            <p className="text-xs text-muted-foreground">Completed journeys</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unique Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Set(journeys.map((j: CompletedJourneySession) => j.user_id)).size}
            </div>
            <p className="text-xs text-muted-foreground">Active users</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Duration</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {journeys.length > 0
                ? `${Math.round(
                    journeys.reduce(
                      (acc: number, j: CompletedJourneySession) =>
                        acc + (j.completed_at.getTime() - j.started_at.getTime()) / (1000 * 60),
                      0
                    ) / journeys.length
                  )}m`
                : "0m"}
            </div>
            <p className="text-xs text-muted-foreground">Average completion time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tenants</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Set(journeys.map((j: CompletedJourneySession) => j.tenant_id)).size}
            </div>
            <p className="text-xs text-muted-foreground">Active tenants</p>
          </CardContent>
        </Card>
      </div>

      {/* Journeys Table */}
      <Card>
        <CardHeader>
          <CardTitle>Completed Journeys</CardTitle>
          <CardDescription>Select journeys to download their generated PDF reports</CardDescription>
        </CardHeader>
        <CardContent>
          <JourneysTable journeys={journeys} />

          {journeys.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-sm">No completed journeys found</p>
              <p className="text-xs mt-1">Try adjusting your filters or date range</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminJourneysPage;

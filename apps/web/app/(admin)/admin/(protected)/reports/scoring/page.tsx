import { GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { appEnvSchema } from "@boost/config/web";
import { JourneyFilters } from "components/admin/reports/journey-filters";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { getCompletedJourneySessions, JourneySessionsFilters } from "lib/journey-sessions";
import { getS3Client } from "services/aws/s3";

interface AdminScoringPageProps {
  searchParams: Promise<{
    tId?: string;
    limit?: string;
    from?: string;
    to?: string;
  }>;
}

const AdminScoringPage = async ({ searchParams }: AdminScoringPageProps) => {
  const params = await searchParams;

  const filters: JourneySessionsFilters = {
    tenantId: params.tId || "all",
    limit: parseInt(params.limit || "50"),
    startDate: params.from || "2025-01-01",
    endDate: params.to || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  };

  const journeys = await getCompletedJourneySessions(filters);
  const journeyIds = journeys.map((journey) => journey.id);

  journeyIds.push("6d468be8-8fef-4224-8159-5532150c07d7");

  const s3Client = getS3Client();
  const bucketName = appEnvSchema.ASSETS_BUCKET_NAME;
  if (!bucketName) {
    return <div>S3 bucket not configured</div>;
  }

  const results = await Promise.allSettled(
    journeyIds.map(async (id) => {
      const Key = `journeys/${id}/output-score.json`;
      await s3Client.send(new HeadObjectCommand({ Bucket: bucketName, Key })); // throws if missing
      const uri = `s3://${bucketName}/${Key}`;
      const url = await getSignedUrl(s3Client, new GetObjectCommand({ Bucket: bucketName, Key }), {
        expiresIn: 900,
      });

      return { journeyId: id, key: Key, uri, url };
    })
  );

  const found = results.filter((r) => r.status === "fulfilled").map((r: any) => r.value);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Scoring Reports</h1>
          <p className="text-muted-foreground">Search and download generated scoring results</p>
        </div>
      </div>

      {/* Filters */}
      <JourneyFilters currentFilters={filters} />

      {/* Scoring Table */}
      <Card>
        <CardHeader>
          <CardTitle>Found Scoring Reports</CardTitle>
          <CardDescription>
            {found.length > 0
              ? `${found.length} scoring report${found.length === 1 ? "" : "s"} found`
              : "No scoring reports found for the selected filters"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {found.length > 0 ? (
            <div>found</div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p className="text-sm">No scoring reports found</p>
              <p className="text-xs mt-1">Try adjusting your filters or date range</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminScoringPage;

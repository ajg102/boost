import { initDao, knex } from "@boost/db";
import { SubmissionsTable } from "components/tenant/dashboard/submissions-table";
import { notFound } from "next/navigation";

interface DashboardPageProps {
  params: Promise<{
    tenantSlug: string;
  }>;
}

const TenantDashboardPage = async ({ params }: DashboardPageProps) => {
  const { tenantSlug } = await params;

  const db = knex();
  const dao = initDao(db);

  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
  if (!tenant) {
    notFound();
  }

  // Fetch tenant statuses to get labels and colors
  const tenantStatuses = await db("tenant_form_submission_status")
    .where("tenant_id", tenant.id)
    .where("is_active", true)
    .whereNull("archived_at")
    .select("status", "label", "base_color");

  // Create a map of status -> { label, base_color }
  const statusMap = new Map(
    tenantStatuses.map((s) => [s.status, { label: s.label, base_color: s.base_color }])
  );

  // Get all form submissions linked to journey sessions for the tenant
  const submissions = await db("form_submission_status_current")
    .join("user", "form_submission_status_current.user_id", "user.id")
    .joinRaw(
      "JOIN journey_session ON (form_submission_status_current.metadata->>'journey_session_id')::uuid = journey_session.id"
    )
    .where("form_submission_status_current.tenant_id", tenant.id)
    .whereRaw("form_submission_status_current.metadata->>'journey_session_id' IS NOT NULL")
    .select(
      "form_submission_status_current.form_submission_id as id",
      "form_submission_status_current.status",
      "form_submission_status_current.created_at as created_at",
      "user.name as user_name",
      "user.email as user_email"
    )
    .orderBy("form_submission_status_current.created_at", "desc");

  // Enrich submissions with status label and base_color
  const enrichedSubmissions = submissions.map((submission) => {
    const statusInfo = statusMap.get(submission.status);
    return {
      ...submission,
      status_label: statusInfo?.label || submission.status,
      status_base_color: statusInfo?.base_color || "gray",
    };
  });

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Submissions Dashboard</h1>
          <p className="text-muted-foreground">
            View and manage all journey submissions for your organization
          </p>
        </div>
      </div>

      {enrichedSubmissions.length > 0 ? (
        <SubmissionsTable submissions={enrichedSubmissions} />
      ) : (
        <div className="text-center py-8 text-muted-foreground">
          <p className="text-sm">No submissions found</p>
          <p className="text-xs mt-1">Start a new journey to create your first submission</p>
        </div>
      )}
    </div>
  );
};

export default TenantDashboardPage;

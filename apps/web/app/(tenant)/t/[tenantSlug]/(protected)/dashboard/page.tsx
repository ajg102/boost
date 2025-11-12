import { initDao, JourneySession, knex } from "@boost/db";
import { auth } from "auth";
import { SubmissionsTable } from "components/tenant/dashboard/submissions-table";
import { notFound } from "next/navigation";

interface DashboardPageProps {
  params: Promise<{
    tenantSlug: string;
  }>;
}

const TenantDashboardPage = async ({ params }: DashboardPageProps) => {
  const { tenantSlug } = await params;
  const session = await auth();

  if (!session || !session.user.id) {
    notFound();
  }

  const db = knex();
  const dao = initDao(db);

  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
  if (!tenant) {
    notFound();
  }

  // Get all journey sessions for the tenant (admin view)
  const submissions = await db<JourneySession>("journey_session")
    .join("user", "journey_session.user_id", "user.id")
    .where("journey_session.tenant_id", tenant.id)
    .select(
      "journey_session.id",
      "journey_session.status",
      "journey_session.started_at",
      "journey_session.completed_at",
      "user.name as user_name",
      "user.email as user_email"
    )
    .orderBy("journey_session.started_at", "desc");

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Submissions Dashboard</h1>
          <p className="text-muted-foreground">
            View and manage all journey submissions for this tenant
          </p>
        </div>
      </div>

      {submissions.length > 0 ? (
        <SubmissionsTable submissions={submissions} />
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

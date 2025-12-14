import { initDao, knex } from "@boost/db";
import { FoundersTable } from "components/tenant/dashboard/founders-table";
import { notFound } from "next/navigation";

async function TenantDashboardUsersPage({ params }: { params: Promise<{ tenantSlug: string }> }) {
  const { tenantSlug } = await params;
  const db = knex();
  const dao = initDao(db);
  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
  if (!tenant) {
    notFound();
  }

  // get all unique users who have a form submission for the tenant
  const users = await db("form_submission")
    .select("user.id", "user.name", "user.email")
    .join("user", "form_submission.user_id", "user.id")
    .where("tenant_id", tenant.id)
    .whereNot("user.is_anonymous", true)
    .distinct();
  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Founders Dashboard</h1>
          <p className="text-muted-foreground">View and manage the founders you support</p>
        </div>
      </div>

      {users.length > 0 ? (
        <FoundersTable founders={users} />
      ) : (
        <div className="text-center py-8 text-muted-foreground">
          <p className="text-sm">No submissions found</p>
          <p className="text-xs mt-1">Start a new journey to create your first submission</p>
        </div>
      )}
    </div>
  );
}

export default TenantDashboardUsersPage;

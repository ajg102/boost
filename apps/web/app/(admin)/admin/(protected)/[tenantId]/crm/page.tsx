import { initDao, knex } from "@boost/db";
import { Alert, AlertDescription, AlertTitle } from "components/ui/alert";

interface AdminCRMPageProps {
  params: Promise<{ tenantId: string }>;
}

const AdminCRMPage = async ({ params }: AdminCRMPageProps) => {
  const { tenantId } = await params;

  // Fetch tenant data to get current email
  const dao = initDao(knex);

  const tenant = await dao.tenant.getTenantById(tenantId);

  if (!tenant) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>Tenant not found.</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <Alert variant="destructive">
        <AlertTitle>Coming Soon</AlertTitle>
        <AlertDescription>This feature is coming soon.</AlertDescription>
      </Alert>
    </div>
  );
};

export default AdminCRMPage;

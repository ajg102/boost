import { initDao, knex } from "@boost/db";
import IntegrationsTabs from "components/integrations/integrations-tabs";
import { Button } from "components/ui/button";
import { Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

interface TenantDashboardIntegrationsPageProps {
  params: Promise<{ tenantSlug: string }>;
}

async function TenantDashboardIntegrationsPage({ params }: TenantDashboardIntegrationsPageProps) {
  const { tenantSlug } = await params;

  const db = knex();
  const dao = initDao(db);
  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
  if (!tenant) {
    notFound();
  }

  const integrations = await dao.integrations.getAllIntegrations(tenant.id);

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Integrations Dashboard</h1>
          <p className="text-muted-foreground">
            View and manage all integrations for your organization
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/integrations/new" className="flex items-center gap-2">
            <Plus size={24} />
            <span className="font-medium">Create New Integration</span>
          </Link>
        </Button>
      </div>
      <IntegrationsTabs integrations={integrations} />
    </div>
  );
}

export default TenantDashboardIntegrationsPage;

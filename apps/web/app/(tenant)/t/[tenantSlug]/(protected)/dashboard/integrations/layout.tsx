import { initDao, knex } from "@boost/db";
import {
  IntegrationForm,
  IntegrationsProvider,
} from "components/integrations/integrations-context";
import { notFound } from "next/navigation";

interface IntegrationsLayoutProps {
  children: React.ReactNode;
  params: Promise<{ tenantSlug: string }>;
}

async function IntegrationsLayout({ children, params }: IntegrationsLayoutProps) {
  const { tenantSlug } = await params;

  const db = knex();
  const dao = initDao(db);

  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
  if (!tenant) {
    notFound();
  }

  // Fetch tenant CRM connections with provider information
  const connections = await dao.integrations.getAllConnections(tenant.id);
  const forms = await dao.form.getByTenantId(tenant.id);

  // Transform to match the component's expected format
  const formattedConnections = connections.map((conn) => ({
    id: conn.id,
    name: conn.provider_name,
    provider: conn.provider_name.toLowerCase(),
    state: conn.state,
    created_at: conn.created_at,
  }));

  const formattedForms = forms.reduce((acc, form) => {
    const slug = form.slug;
    if (!acc[slug]) {
      acc[slug] = [];
    }
    acc[slug].push({
      id: form.id,
      name: `${form.title} v${form.version}`,
      state: form.state,
      version: form.version,
    });
    return acc;
  }, {} as Record<string, IntegrationForm[]>);

  return (
    <IntegrationsProvider connections={formattedConnections} forms={formattedForms}>
      {children}
    </IntegrationsProvider>
  );
}

export default IntegrationsLayout;

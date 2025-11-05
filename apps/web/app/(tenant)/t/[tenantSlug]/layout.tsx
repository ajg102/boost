import { initDao, knex } from "@boost/db";
import { BoostBadge } from "components/boost-badge";
import { TenantHeader } from "components/tenant/tenant-header";
import { ThemeProvider } from "components/theme-provider";
import { TrackingProvider } from "components/tracking";
import { PageViewTracker } from "components/tracking/page-view-tracker";
import { tenantToTheme } from "lib/theme-config";
import { notFound } from "next/navigation";
import React from "react";
import isTenantValid from "services/tenants/isTenantValid";

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ tenantSlug?: string }>;
};

const Layout = async ({ children, params }: LayoutProps) => {
  const { tenantSlug } = await params;
  if (!tenantSlug) notFound();

  const dao = initDao(knex());
  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
  if (!tenant) notFound();

  // Validate tenant access
  if (!isTenantValid(tenant)) {
    notFound();
  }

  const brand = await dao.tenantBrand.getByTenantId(tenant.id);
  const theme = tenantToTheme(tenant, brand ?? null);

  return (
    <TrackingProvider config={{ tenantId: tenant.id }}>
      <PageViewTracker />
      <ThemeProvider initialTheme={theme} tenant={tenant}>
        <main className="flex-1 min-h-screen flex flex-col">
          <TenantHeader />
          {children}
        </main>
        <BoostBadge />
      </ThemeProvider>
    </TrackingProvider>
  );
};

export default Layout;

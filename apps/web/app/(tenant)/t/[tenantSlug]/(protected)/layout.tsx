import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { DashboardSettingsProvider } from "components/tenant/dashboard/dashboard-settings-context";
import {
  TenantSidebar,
  TenantSidebarContent,
  TenantSidebarProvider,
} from "components/tenant/tenant-sidebar";
import { Card } from "components/ui/card";
import { AppError } from "models/error";
import { notFound, unauthorized } from "next/navigation";
import React from "react";
import getDashboardSettingsForUser from "services/tenants/getDashboardSettingsForUser";

/**
 * Renders protected tenant UI only for an authenticated user with viewer access to the tenant identified by `tenantSlug`.
 *
 * Checks the current session, verifies the tenant exists, and enforces that the authenticated user has the "viewer" relation for that tenant. If any check fails, returns the appropriate Next.js navigation response.
 *
 * @param children - React nodes to render if access is granted
 * @param params - Object (resolved promise) containing `tenantSlug` used to identify the tenant
 * @returns The `children` wrapped in a fragment when access is allowed; otherwise returns `notFound()` or `unauthorized()` navigation responses
 */
async function TenantProtectedLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenantSlug: string }>;
}) {
  const session = await auth();
  const { tenantSlug } = await params;
  if (!session) {
    return unauthorized();
  }
  const db = knex();
  const dao = initDao(db);
  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
  if (!tenant) {
    return notFound();
  }
  const openfga = new OpenFgaDao();
  const allowed = await openfga.check({
    user: user(session.user.id),
    relation: "viewer",
    object: obj("tenant", tenant.id),
  });
  if (!allowed) {
    return unauthorized();
  }

  const dashboardSettings = await getDashboardSettingsForUser(session.user.id, tenant.id);
  if (dashboardSettings instanceof AppError) {
    return notFound();
  }

  return (
    <DashboardSettingsProvider dashboardSettings={dashboardSettings}>
      <div className="flex flex-col px-6 pt-4 h-[calc(100vh-4rem)]">
        <Card className="p-0 overflow-hidden flex-1">
          <TenantSidebarProvider>
            <div className="flex h-full">
              <TenantSidebar />
              <TenantSidebarContent>{children}</TenantSidebarContent>
            </div>
          </TenantSidebarProvider>
        </Card>
      </div>
    </DashboardSettingsProvider>
  );
}

export default TenantProtectedLayout;

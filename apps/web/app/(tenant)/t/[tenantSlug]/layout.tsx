import { initDao, knex } from "@boost/db";
import { auth } from "auth";
import { BoostBadge } from "components/boost-badge";
import { TenantHeader } from "components/tenant/tenant-header";
import { ThemeProvider } from "components/theme-provider";
import { TrackingProvider } from "components/tracking";
// import { PageViewTracker } from "components/tracking/page-view-tracker";
import { tenantToTheme } from "lib/theme-config";
import { AppError } from "models/error";
import { tenantSettingsSchema } from "models/tenant/settings";
import { notFound } from "next/navigation";
import React from "react";
import getDashboardSettingsForUser from "services/tenants/getDashboardSettingsForUser";
import isTenantValid from "services/tenants/isTenantValid";

// async function getTenantSeoConfig(tenantSlug: string) {
//   const dao = initDao(knex());
//   const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
//   if (!tenant) {
//     return {
//       allowIndex: false,
//       canonicalHost: `https://getboost.tech`,
//       titleSuffix: " | Boost",
//     };
//   }
//   return {
//     allowIndex: false,
//     canonicalHost: `https://${tenantSlug}.getboost.tech`,
//     titleSuffix: `${tenant.display_name} | Boost`,
//   };
// }

// export async function generateMetadata({
//   params,
// }: {
//   params: { tenantSlug: string };
// }): Promise<Metadata> {
//   const h = await headers();
//   const host = h.get("x-forwarded-host") || h.get("host") || "getboost.tech";
//   const proto = h.get("x-forwarded-proto") || "https";
//   const base = `${proto}://${host}`;
//   const IS_PROD = process.env.NEXT_PUBLIC_APP_ENV === "prod";

//   const cfg = await getTenantSeoConfig(params.tenantSlug);

//   // Canonical strategy:
//   // 1) Strict: always canonicalize tenants back to main site to concentrate SEO:
//   // const canonical = `https://getboost.tech/`; // or a mapped path if you have one
//   // 2) Tenant-unique (opt-in): canonical to their own host:
//   const canonical = "https://getboost.tech/";

//   return {
//     metadataBase: new URL(base),
//     title: {
//       default: `Boost Tenant`,
//       template: `%s${cfg.titleSuffix}`,
//     },
//     description:
//       "Powered by Boost. AI-driven matching and founder journey tools for entrepreneurial ecosystems.",
//     openGraph: {
//       type: "website",
//       siteName: "Boost",
//       url: base,
//       title: `Boost Tenant`,
//       description:
//         "Powered by Boost. AI-driven matching and founder journey tools for entrepreneurial ecosystems.",
//     },
//     twitter: {
//       card: "summary_large_image",
//       title: `Boost Tenant`,
//       description: "AI-powered matching and founder journeys.",
//     },
//     alternates: { canonical },
//     robots: "noindex, nofollow",
//   };
// }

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

  const session = await auth();

  let settings = await getDashboardSettingsForUser(session?.user?.id, tenant.id);
  if (settings instanceof AppError) {
    settings = {
      isEditor: false,
      isViewer: false,
      statuses: [],
      settings: tenantSettingsSchema.parse({}),
    };
  }

  const brand = await dao.tenantBrand.getByTenantId(tenant.id);
  const theme = tenantToTheme(tenant, brand ?? null);

  return (
    <TrackingProvider config={{ tenantId: tenant.id }}>
      <ThemeProvider initialTheme={theme} tenant={tenant}>
        <main className="flex-1 min-h-screen flex flex-col">
          <TenantHeader settings={settings} />
          {children}
        </main>
        <BoostBadge />
      </ThemeProvider>
    </TrackingProvider>
  );
};

export default Layout;

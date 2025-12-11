import { initDao, knex } from "@boost/db";
import { PublicResourcesList } from "components/tenant/public-resources/public-resources-list";
import { Metadata } from "next";
import { notFound } from "next/navigation";

type PageProps = {
  params: Promise<{ tenantSlug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { tenantSlug } = await params;
  const dao = initDao(knex());
  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);

  if (!tenant) {
    return {
      title: "Resource Library",
    };
  }

  return {
    title: `Resource Library | ${tenant.display_name}`,
    description: "Browse our curated collection of resources for entrepreneurs",
  };
}

export default async function TenantResourcesPage({ params }: PageProps) {
  const { tenantSlug } = await params;

  const dao = initDao(knex());
  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);

  if (!tenant) {
    notFound();
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Resource Library</h1>
          <p className="text-muted-foreground mt-2">
            Browse our curated collection of resources for entrepreneurs
          </p>
        </div>

        {/* Resources List */}
        <PublicResourcesList tenantSlug={tenantSlug} />
      </div>
    </div>
  );
}

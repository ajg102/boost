async function TenantPage({ params }: { params: Promise<{ tenantSlug: string }> }) {
  const { tenantSlug } = await params;
  return (
    <div>
      <h1>Tenant Page</h1>
      <p>Tenant Slug: {tenantSlug}</p>
    </div>
  );
}

export default TenantPage;

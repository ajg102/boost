async function TenantFormPage({
  params,
}: {
  params: Promise<{ tenantSlug: string; formSlug: string }>;
}) {
  const { tenantSlug, formSlug } = await params;
  return (
    <div>
      <h1>Tenant Form Page</h1>
      <p>Tenant Slug: {tenantSlug}</p>
      <p>Form Slug: {formSlug}</p>
    </div>
  );
}

export default TenantFormPage;

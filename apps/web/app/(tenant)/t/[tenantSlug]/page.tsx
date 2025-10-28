import { redirect } from "next/navigation";

async function TenantPage({ params }: { params: Promise<{ tenantSlug: string }> }) {
  redirect("/intake");
}

export default TenantPage;

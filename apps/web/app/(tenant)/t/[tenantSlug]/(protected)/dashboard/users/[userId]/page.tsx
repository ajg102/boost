import { getFounderProfile } from "app/actions/founders/getFounderProfile";
import { FounderPageWrapper } from "components/tenant/dashboard/founder-page-wrapper";
import { isErr } from "models/error/utils";
import { notFound } from "next/navigation";

export default async function TenantDashboardUsersUserIdPage({
  params,
}: {
  params: Promise<{ userId: string; tenantSlug: string }>;
}) {
  const { userId, tenantSlug } = await params;

  const founderProfile = await getFounderProfile({ tenantSlug, userId });
  if (isErr(founderProfile)) {
    return notFound();
  }

  const { user, profile, tenant_id } = founderProfile.data;

  return (
    <FounderPageWrapper
      user={user}
      tenantId={tenant_id}
      tenantSlug={tenantSlug}
      profile={profile}
    />
  );
}

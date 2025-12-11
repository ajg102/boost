import { redirect } from "next/navigation";

/**
 * Settings page redirects to feature flags by default.
 */
export default async function SettingsPage({
  params,
}: {
  params: Promise<{ tenantSlug: string }>;
}) {
  redirect(`/dashboard/settings/feature-flags`);
}

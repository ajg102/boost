"use client";

import { useDashboardSettings } from "components/tenant/dashboard/dashboard-settings-context";
import { ResourcesList } from "components/tenant/dashboard/resources/resources-list";
import { Alert, AlertDescription, AlertTitle } from "components/ui/alert";
import { Button } from "components/ui/button";
import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

/**
 * Resources page for tenant dashboard.
 * Checks if the resources feature flag is enabled and shows appropriate content.
 */
export default function TenantDashboardResourcesPage() {
  const params = useParams<{ tenantSlug: string }>();
  const tenantSlug = params.tenantSlug;
  const { dashboardSettings } = useDashboardSettings();
  const isEnabled = dashboardSettings.settings.feature_flags.enable_resources;

  if (!isEnabled) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Resources</h1>
            <p className="text-muted-foreground mt-2">
              Manage and organize resources for your organization
            </p>
          </div>

          <Alert variant="default" className="border-amber-200 bg-amber-50 dark:bg-amber-950/20">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-500" />
            <AlertTitle className="text-amber-900 dark:text-amber-100">
              Resources Feature Not Enabled
            </AlertTitle>
            <AlertDescription className="text-amber-800 dark:text-amber-200">
              <p className="mb-4">
                The resources feature is currently disabled for your organization. To enable it:
              </p>
              <ol className="list-decimal list-inside space-y-2 mb-4">
                <li>Navigate to Settings in the sidebar</li>
                <li>Go to the Feature Flags section</li>
                <li>Toggle on the "Enable Resources" feature flag</li>
              </ol>
              <Button asChild variant="default" className="mt-2">
                <Link href="/dashboard/settings/feature-flags">Go to Settings</Link>
              </Button>
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Resources</h1>
          <p className="text-muted-foreground mt-2">
            Manage and organize resources for your organization
          </p>
        </div>

        <ResourcesList tenantSlug={tenantSlug} />
      </div>
    </div>
  );
}

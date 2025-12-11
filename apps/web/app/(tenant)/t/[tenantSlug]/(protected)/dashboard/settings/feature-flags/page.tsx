"use client";

import { useDashboardSettings } from "components/tenant/dashboard/dashboard-settings-context";
import FeatureFlagToggle from "components/tenant/dashboard/feature-flag-toggle";

export default function FeatureFlagsPage() {
  const { dashboardSettings } = useDashboardSettings();
  const { feature_flags } = dashboardSettings.settings;
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Feature Flags</h1>
          <p className="text-muted-foreground mt-2">Manage feature flags for your organization.</p>
        </div>
        <FeatureFlagToggle
          title="Enable Organization Dashboard"
          featureFlagKey="enable_submission_dashboard"
          value={feature_flags.enable_submission_dashboard}
          description="Enable the organization dashboard for your organization."
          disabled={true}
        />
        <FeatureFlagToggle
          title="Enable Detailed Scoring"
          featureFlagKey="enable_detailed_scoring"
          value={feature_flags.enable_detailed_scoring}
          description="Enable the detailed scoring for your organization."
          disabled={true}
        />
        <FeatureFlagToggle
          title="Enable Resources"
          featureFlagKey="enable_resources"
          value={feature_flags.enable_resources}
          description="Enable the resources for your organization."
        />
      </div>
    </div>
  );
}

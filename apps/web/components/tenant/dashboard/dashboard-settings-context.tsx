"use client";

import { TenantFormSubmissionStatus } from "@boost/db";
import { TenantSettings } from "models/tenant/settings";
import { createContext, useCallback, useContext, useState } from "react";

export interface DashboardSettings {
  isEditor: boolean;
  isViewer: boolean;
  statuses: TenantFormSubmissionStatus[];
  settings: TenantSettings;
}

interface DashboardSettingsContextValue {
  dashboardSettings: DashboardSettings;
  updateFeatureFlag: (
    key: keyof NonNullable<TenantSettings["feature_flags"]>,
    value: boolean
  ) => void;
}

const DashboardSettingsContext = createContext<DashboardSettingsContextValue | null>(null);

interface DashboardSettingsProviderProps {
  children: React.ReactNode;
  dashboardSettings: DashboardSettings;
}

/**
 * Provides dashboard settings (statuses, permissions, tenant settings) to descendant components.
 *
 * The provider exposes dashboard settings via context so child components can access status information,
 * permissions, and tenant settings without prop drilling or redundant API calls.
 *
 * @param children - React children that will receive the dashboard settings context
 * @param dashboardSettings - Dashboard settings including statuses, permissions, and tenant settings
 * @returns The DashboardSettingsContext provider element that wraps `children`
 */
export function DashboardSettingsProvider({
  children,
  dashboardSettings: initialDashboardSettings,
}: DashboardSettingsProviderProps) {
  const [dashboardSettings, setDashboardSettings] = useState(initialDashboardSettings);

  const updateFeatureFlag = useCallback(
    (key: keyof NonNullable<TenantSettings["feature_flags"]>, value: boolean) => {
      setDashboardSettings((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          feature_flags: {
            ...(prev.settings.feature_flags ?? {}),
            [key]: value,
          },
        },
      }));
    },
    []
  );

  return (
    <DashboardSettingsContext.Provider value={{ dashboardSettings, updateFeatureFlag }}>
      {children}
    </DashboardSettingsContext.Provider>
  );
}

/**
 * Retrieves the current dashboard settings context value.
 *
 * @returns The dashboard settings context value containing `dashboardSettings`.
 * @throws Error if used outside of a `DashboardSettingsProvider`.
 */
export function useDashboardSettings(): DashboardSettingsContextValue {
  const context = useContext(DashboardSettingsContext);
  if (!context) {
    throw new Error("useDashboardSettings must be used within a DashboardSettingsProvider");
  }
  return context;
}

/**
 * Hook to get only the statuses from dashboard settings.
 *
 * @returns Array of status objects with status, label, and base_color
 */
export function useDashboardStatuses() {
  const { dashboardSettings } = useDashboardSettings();
  return dashboardSettings.statuses;
}

/**
 * Hook to get a status by its status key.
 *
 * @param status - The status key to look up
 * @returns The status object if found, undefined otherwise
 */
export function useDashboardStatus(status: string) {
  const statuses = useDashboardStatuses();
  return statuses.find((s) => s.status === status);
}

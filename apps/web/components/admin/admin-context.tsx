"use client";

import { useParams } from "next/navigation";
import type { ReactNode } from "react";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { TenantWithMeta } from "services/tenants/getTenants";

interface AdminContextValue {
  // Tenant data
  tenants: TenantWithMeta[];
  selectedTenant: TenantWithMeta | null;
}

const AdminContext = createContext<AdminContextValue | null>(null);

interface AdminProviderProps {
  children: ReactNode;
  initialTenants: TenantWithMeta[];
}

/**
 * Provides admin-related state (tenant list and currently selected tenant) to descendant components.
 *
 * The provider exposes `tenants` and `selectedTenant` via context so child components can read tenant data.
 *
 * @param children - React children that will receive the admin context
 * @param initialTenants - Initial list of tenants to populate the context
 * @returns The AdminContext provider element that wraps `children`
 */
export function AdminProvider({ children, initialTenants }: AdminProviderProps) {
  const params = useParams();
  const [tenants, setTenants] = useState<TenantWithMeta[]>(initialTenants);

  // Update tenants when initialTenants prop changes
  useEffect(() => {
    setTenants(initialTenants);
  }, [initialTenants]);

  // Derive selected tenant from search params
  const selectedTenant = useMemo(() => {
    const tenantId = params.tenantId;
    if (!tenantId) return null;
    return tenants.find((tenant) => tenant.id === tenantId) || null;
  }, [tenants, params.tenantId]);

  const value: AdminContextValue = useMemo(
    () => ({
      // Tenant data
      tenants,
      selectedTenant,
    }),
    [tenants, selectedTenant]
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

/**
 * Retrieves the current admin context value.
 *
 * @returns The admin context value containing `tenants` and `selectedTenant`.
 * @throws Error if used outside of an `AdminProvider`.
 */
export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error("useAdmin must be used within an AdminProvider");
  }
  return context;
}

/**
 * Provides access to the list of tenants and the currently selected tenant from the admin context.
 *
 * @returns An object with `tenants` — the array of tenants, and `selectedTenant` — the currently selected tenant or `null`.
 */
export function useTenants() {
  const { tenants, selectedTenant } = useAdmin();
  return { tenants, selectedTenant };
}
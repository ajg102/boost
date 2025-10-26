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

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error("useAdmin must be used within an AdminProvider");
  }
  return context;
}

// Convenience hooks for specific parts of the context
export function useTenants() {
  const { tenants, selectedTenant } = useAdmin();
  return { tenants, selectedTenant };
}

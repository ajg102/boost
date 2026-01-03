"use client";

import { createContext, useContext } from "react";

export interface IntegrationConnection {
  id: string;
  name: string;
  provider: string;
  state: string;
  created_at: Date;
}

export interface IntegrationForm {
  id: string;
  name: string;
  state: string;
  version: number;
}

interface IntegrationsContextValue {
  connections: IntegrationConnection[];
  forms: Record<string, IntegrationForm[]>;
}

const IntegrationsContext = createContext<IntegrationsContextValue | null>(null);

interface IntegrationsProviderProps {
  children: React.ReactNode;
  connections: IntegrationConnection[];
  forms: Record<string, IntegrationForm[]>;
}

/**
 * Provides integration connections data to descendant components.
 *
 * @param children - React children that will receive the integrations context
 * @param connections - List of integration connections for the tenant
 * @returns The IntegrationsContext provider element that wraps `children`
 */
export function IntegrationsProvider({ children, connections, forms }: IntegrationsProviderProps) {
  return (
    <IntegrationsContext.Provider value={{ connections, forms }}>
      {children}
    </IntegrationsContext.Provider>
  );
}

/**
 * Retrieves the current integrations context value.
 *
 * @returns The integrations context value containing `connections`.
 * @throws Error if used outside of an `IntegrationsProvider`.
 */
export function useIntegrations() {
  const context = useContext(IntegrationsContext);
  if (!context) {
    throw new Error("useIntegrations must be used within an IntegrationsProvider");
  }
  return context;
}

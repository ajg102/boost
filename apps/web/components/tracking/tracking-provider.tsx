"use client";

import { useSession } from "next-auth/react";
import { createContext, ReactNode, useContext } from "react";
import type { TrackingConfig, TrackingHookReturn } from "./types";
import { useTracking } from "./use-tracking";

interface TrackingContextValue extends TrackingHookReturn {
  config: TrackingConfig;
}

const TrackingContext = createContext<TrackingContextValue | null>(null);

interface TrackingProviderProps {
  children: ReactNode;
  config?: TrackingConfig;
}

/**
 * Provides tracking context to descendants and injects session-derived `sessionId` and `userId` into the tracking configuration.
 *
 * The component merges the optional `config` prop with session values (`session.id` → `sessionId`, `session.user.id` → `userId`), passes the merged configuration to the tracking hook, and exposes the resulting tracking utilities and config via context to children.
 *
 * @param children - React nodes to be rendered within the provider
 * @param config - Optional tracking configuration to merge with session-derived values
 * @returns The provider element that supplies tracking context to its descendants
 */
export function TrackingProvider({ children, config = {} }: TrackingProviderProps) {
  const { data: session } = useSession();

  // Extract session and user info from context
  const sessionConfig: TrackingConfig = {
    ...config,
    sessionId: session?.id,
    userId: session?.user.id,
    tenantId: config.tenantId, // Pass through tenantId from config
  };

  const tracking = useTracking(sessionConfig);

  if (!sessionConfig.sessionId || !sessionConfig.userId) {
    return null;
  }

  const contextValue: TrackingContextValue = {
    ...tracking,
    config: sessionConfig,
  };

  return <TrackingContext.Provider value={contextValue}>{children}</TrackingContext.Provider>;
}

/**
 * Hook to access tracking functionality from anywhere in the component tree.
 * Must be used within a TrackingProvider.
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { track, trackClick } = useTrackingContext();
 *
 *   const handleCustomEvent = () => {
 *     track("custom_event", { value: 42 });
 *   };
 *
 *   return <button onClick={handleCustomEvent}>Track me</button>;
 * }
 * ```
 */
export function useTrackingContext(): TrackingContextValue {
  const context = useContext(TrackingContext);

  if (!context) {
    throw new Error("useTrackingContext must be used within a TrackingProvider");
  }

  return context;
}

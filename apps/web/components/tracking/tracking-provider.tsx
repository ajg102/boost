"use client";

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
 * Provides tracking utilities to descendants and injects session-aware defaults into the tracking configuration.
 *
 * The provider merges the optional `config` prop with session-derived values: when the current session type is `"tenant"` it adds `sessionId` from the session, and when the session type is `"global"` it adds `userId` from the session. The resulting configuration is passed to the tracking hook and made available via context to children.
 *
 * @example
 * ```tsx
 * <TrackingProvider config={{ sessionId: "user-session-123" }}>
 *   <App />
 * </TrackingProvider>
 * ```
 */
export function TrackingProvider({ children, config = {} }: TrackingProviderProps) {
  const sessionContext = { session: { type: "tenant", id: "123", userId: "456" } }; // useSession();
  const session = sessionContext?.session;

  // Extract session and user info from context
  const sessionConfig: TrackingConfig = {
    ...config,
    ...(session?.type === "tenant" && { sessionId: session.id }),
    ...(session?.type === "global" && { userId: session.userId }),
  };

  const tracking = useTracking(sessionConfig);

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

"use client";

import {
  defaultShouldDehydrateQuery,
  isServer,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { ReactNode } from "react";

/**
 * Record a client-side error with structured context for centralized reporting.
 *
 * Logs the provided `error` and `context` to the console and serves as a single place to add external reporting integrations (e.g., Sentry).
 *
 * @param error - The error to record
 * @param context - Additional metadata as key/value pairs to include with the error
 */
function logClientError(error: Error, context: Record<string, unknown>) {
  console.error("Query error:", error, context);

  // TODO: log to Sentry
}

/**
 * Creates a pre-configured TanStack QueryClient for client-side React Query usage.
 *
 * The returned client uses conservative defaults suitable for browser apps:
 * - Queries: 5-minute stale time, 10-minute garbage-collection time, no refetch on window focus,
 *   and a retry policy that skips retries for `UnauthorizedError` and `ValidationError` and otherwise
 *   retries up to 3 times.
 * - Mutations: does not retry on `UnauthorizedError` or `ValidationError`, retries server errors once,
 *   and reports mutation errors to `logClientError` with `{ type: "mutation", variables, context }`.
 *
 * @returns A configured QueryClient instance ready to be passed to a QueryClientProvider.
 */
function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5, // 5 minutes
        gcTime: 1000 * 60 * 10, // 10 minutes (formerly cacheTime)
        retry: (failureCount, error: Error) => {
          // Don't retry on authentication or validation errors
          if (error?.name === "UnauthorizedError" || error?.name === "ValidationError") {
            return false;
          }
          // Retry up to 3 times for other errors
          return failureCount < 3;
        },
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: (failureCount, error: Error) => {
          // Don't retry mutations on client errors (4xx)
          if (error?.name === "UnauthorizedError" || error?.name === "ValidationError") {
            return false;
          }
          // Retry once for other errors (network, server, etc.)
          return failureCount < 1;
        },
        onError: (error: Error, variables: unknown, context: unknown) => {
          let stringifiedVariables: string;
          try {
            stringifiedVariables = JSON.stringify(variables);
          } catch {
            stringifiedVariables = "[Unstringifiable variables]";
          }
          logClientError(error, {
            type: "mutation",
            variables: stringifiedVariables,
            context,
          });
        },
      },
      dehydrate: {
        // include pending queries so they can stream in
        shouldDehydrateQuery: (q) => defaultShouldDehydrateQuery(q) || q.state.status === "pending",
        // keep errors visible for Next.js to detect dynamic routes, per docs
        shouldRedactErrors: () => false,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined = undefined;

/**
 * Provide a QueryClient instance appropriate for the current runtime environment.
 *
 * @returns A QueryClient: a new instance is created for server calls; in the browser a lazily-initialized shared instance is returned and reused.
 */
function getQueryClient() {
  if (isServer) {
    // Server: always make a new query client
    return createQueryClient();
  } else {
    // Browser: make a new query client if we don't already have one
    // This is very important, so we don't re-make a new client if React
    // suspends during the initial render. This may not be needed if we
    // have a suspense boundary BELOW the creation of the query client
    if (!browserQueryClient) browserQueryClient = createQueryClient();
    return browserQueryClient;
  }
}

interface QueryProviderProps {
  children: ReactNode;
}

/**
 * Provides a TanStack Query client to the React tree.
 *
 * Creates a single QueryClient instance lazily (persisting it for the component's lifetime)
 * and wraps `children` with a QueryClientProvider so hooks in the subtree can access the client.
 */
export function QueryProvider({ children }: QueryProviderProps) {
  const queryClient = getQueryClient();

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
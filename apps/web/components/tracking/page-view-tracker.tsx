"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTrackingContext } from "./tracking-provider";

/**
 * Emit `page_view` tracking events on Next.js navigation changes.
 *
 * Deduplicates consecutive identical locations and records metadata including `path`, `url`,
 * `search_params`, `referrer`, `title`, and optional navigation performance timings when available.
 * Waits for DOM readiness (DOMContentLoaded or window load) before emitting events to ensure a session
 * is available. Tracking delivery is delegated to the shared tracker and failures are caught and
 * logged to the console.
 */
export function PageViewTracker() {
  const { track } = useTrackingContext();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastLocationRef = useRef<string | null>(null);
  const [isDocumentReady, setIsDocumentReady] = useState(false);

  // Wait for DOM content loaded or window loaded
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }

    // Check if document is already loaded
    if (document.readyState === "complete" || document.readyState === "interactive") {
      setIsDocumentReady(true);
      return;
    }

    // Set up event listeners for DOMContentLoaded or load
    const handleReady = () => {
      setIsDocumentReady(true);
    };

    // Listen for DOMContentLoaded (fires when DOM is ready)
    document.addEventListener("DOMContentLoaded", handleReady);
    // Listen for load (fires when all resources are loaded)
    window.addEventListener("load", handleReady);

    return () => {
      document.removeEventListener("DOMContentLoaded", handleReady);
      window.removeEventListener("load", handleReady);
    };
  }, []);

  // Track page view when document is ready and pathname changes
  useLayoutEffect(() => {
    if (!isDocumentReady || !pathname) {
      return;
    }

    const search = searchParams?.toString() ?? "";
    const locationKey = `${pathname}?${search}`;

    if (lastLocationRef.current === locationKey) {
      return;
    }

    lastLocationRef.current = locationKey;

    const props: Record<string, unknown> = {
      path: pathname,
      url: locationKey,
      search_params: search ? Object.fromEntries(searchParams!.entries()) : {},
      referrer: typeof document !== "undefined" ? document.referrer || null : null,
      title: typeof document !== "undefined" ? document.title || null : null,
    };

    if (typeof performance !== "undefined" && "getEntriesByType" in performance) {
      const [navTiming] = performance.getEntriesByType(
        "navigation"
      ) as PerformanceNavigationTiming[];
      if (navTiming) {
        props.performance = {
          duration_ms: Math.round(navTiming.duration),
          dom_content_loaded_ms: Math.round(navTiming.domContentLoadedEventEnd),
          first_byte_ms: Math.round(navTiming.responseStart - navTiming.requestStart),
        };
      }
    }

    track("page_view", props).catch((error) => {
      console.error("Failed to record page view", error);
    });
  }, [pathname, searchParams, track, isDocumentReady]);

  return null;
}
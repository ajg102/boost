"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { useTrackingContext } from "./tracking-provider";

/**
 * Watches Next.js navigation updates and emits `page_view` tracking events with contextual metadata.
 *
 * The tracker deduplicates consecutive identical locations, captures key performance metrics when
 * available, and defers to the shared tracking queue for efficient delivery.
 */
export function PageViewTracker() {
  const { track } = useTrackingContext();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastLocationRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname) {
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
  }, [pathname, searchParams, track]);

  return null;
}

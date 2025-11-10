"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import type { QueuedEvent, TrackingConfig, TrackingEvent, TrackingHookReturn } from "./types";

const DEFAULT_CONFIG: Required<TrackingConfig> = {
  apiUrl: "/api/events",
  sessionId: null,
  userId: null,
  tenantId: null,
  programId: null,
  optimistic: true,
  retry: {
    maxAttempts: 3,
    delayMs: 1000,
    backoffMultiplier: 2,
  },
  batch: {
    maxSize: 10,
    flushIntervalMs: 5000,
  },
};

/**
 * Records tracking events and delivers them to the configured API with batching and retry/backoff.
 *
 * Supports optimistic queuing or immediate send with fallback, automatic batch flushing, exponential
 * backoff retries up to the configured maximum, and delivery of remaining events on unmount.
 *
 * @param config - Optional overrides for defaults (apiUrl, sessionId, userId, tenantId, programId, optimistic, retry, batch).
 *                 Note: `retry` and `batch` sub-objects are merged with defaults; `optimistic` controls whether events
 *                 are queued immediately (`true`) or attempted to be sent synchronously with a queue fallback on failure (`false`).
 * @returns An object exposing:
 *          - `track(eventName, properties)` — enqueue or send a custom event named `eventName` with `properties`.
 *          - `trackClick(element, properties)` — capture DOM metadata from `element`, merge `properties`, and track a `"click"` event.
 *          - `flush()` — force an immediate flush of the current queue.
 *          - `getSessionId()` — current session id from the tracking configuration/context.
 *          - `getUserId()` — current user id from the tracking configuration/context.
 */
export function useTracking(config: TrackingConfig = {}): TrackingHookReturn {
  const queueRef = useRef<QueuedEvent[]>([]);
  const flushTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isProcessingRef = useRef(false);

  const finalConfig: Required<TrackingConfig> = useMemo(() => {
    return {
      ...DEFAULT_CONFIG,
      ...config,
      retry: { ...DEFAULT_CONFIG.retry, ...(config.retry ?? {}) },
      batch: { ...DEFAULT_CONFIG.batch, ...(config.batch ?? {}) },
    };
  }, [config]);

  // Process the event queue
  const processQueue = useCallback(async () => {
    if (isProcessingRef.current || queueRef.current.length === 0) {
      return;
    }

    isProcessingRef.current = true;
    const events = [...queueRef.current];
    queueRef.current = [];

    try {
      const response = await fetch(finalConfig.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(events.map(({ id, timestamp, retryCount, ...event }) => event)),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (!result.ok) {
        throw new Error(result.error || "Unknown error");
      }
    } catch (error) {
      // Retry failed events
      const failedEvents = events
        .filter((event) => event.retryCount < finalConfig.retry.maxAttempts)
        .map((event) => ({
          ...event,
          retryCount: event.retryCount + 1,
        }));

      if (failedEvents.length > 0) {
        const delay =
          finalConfig.retry.delayMs *
          Math.pow(finalConfig.retry.backoffMultiplier, failedEvents[0].retryCount - 1);

        // Clear any existing retry timeout
        if (retryTimeoutRef.current) {
          clearTimeout(retryTimeoutRef.current);
        }

        retryTimeoutRef.current = setTimeout(() => {
          retryTimeoutRef.current = null;
          queueRef.current.unshift(...failedEvents);
          processQueue();
        }, delay);
      }
    } finally {
      isProcessingRef.current = false;
    }
  }, [finalConfig]);

  // Flush events immediately
  const flush = useCallback(async () => {
    if (flushTimeoutRef.current) {
      clearTimeout(flushTimeoutRef.current);
      flushTimeoutRef.current = null;
    }
    await processQueue();
  }, [processQueue]);

  // Schedule automatic flush
  const scheduleFlush = useCallback(() => {
    if (flushTimeoutRef.current) {
      clearTimeout(flushTimeoutRef.current);
    }

    flushTimeoutRef.current = setTimeout(() => {
      processQueue();
    }, finalConfig.batch.flushIntervalMs);
  }, [processQueue, finalConfig.batch.flushIntervalMs]);

  // Add event to queue
  const addToQueue = useCallback(
    (event: TrackingEvent) => {
      const queuedEvent: QueuedEvent = {
        ...event,
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: Date.now(),
        retryCount: 0,
      };

      queueRef.current.push(queuedEvent);

      // Flush if batch is full
      if (queueRef.current.length >= finalConfig.batch.maxSize) {
        flush();
      } else {
        scheduleFlush();
      }
    },
    [finalConfig.batch.maxSize, flush, scheduleFlush]
  );

  // Track a custom event
  const track = useCallback(
    async (eventName: string, properties: Record<string, any> = {}) => {
      const event: TrackingEvent = {
        session_id: finalConfig.sessionId,
        user_id: finalConfig.userId,
        tenant_id: finalConfig.tenantId,
        program_id: finalConfig.programId,
        name: eventName,
        props: properties,
        ts: new Date().toISOString(),
      };

      if (finalConfig.optimistic) {
        addToQueue(event);
      } else {
        try {
          const response = await fetch(finalConfig.apiUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify(event),
          });

          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }

          const result = await response.json();
          if (!result.ok) {
            throw new Error(result.error || "Unknown error");
          }
        } catch (error) {
          console.error("Failed to track event:", error);
          // Fallback to queue for retry
          addToQueue(event);
        }
      }
    },
    [finalConfig, addToQueue]
  );

  // Track a click event
  const trackClick = useCallback(
    async (element: HTMLElement, properties: Record<string, any> = {}) => {
      const elementProps = {
        element_id: element.id || null,
        element_class: element.className || null,
        element_tag: element.tagName.toLowerCase(),
        element_text: element.textContent?.trim().substring(0, 100) || null,
        element_href: (element as HTMLAnchorElement).href || null,
        element_type: element.getAttribute("type") || null,
        element_role: element.getAttribute("role") || null,
        element_aria_label: element.getAttribute("aria-label") || null,
        ...properties,
      };

      await track("click", elementProps);
    },
    [track]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (flushTimeoutRef.current) {
        clearTimeout(flushTimeoutRef.current);
        flushTimeoutRef.current = null;
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
        retryTimeoutRef.current = null;
      }
      // Flush remaining events
      if (queueRef.current.length > 0) {
        processQueue();
      }
    };
  }, [processQueue]);

  return {
    track,
    trackClick,
    flush,
    getSessionId: () => finalConfig.sessionId,
    getUserId: () => finalConfig.userId,
  };
}
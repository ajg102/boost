"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import type {
  QueuedEvent,
  TrackingConfig,
  TrackingEvent,
  TrackingHookReturn,
} from "types/tracking";

const DEFAULT_CONFIG: Required<TrackingConfig> = {
  apiUrl: "/api/events",
  sessionId: null,
  userId: null,
  tenantId: null,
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
 * React hook that records and delivers tracking events with configurable batching, retry/backoff, and optimistic delivery.
 *
 * The hook maintains an in-memory queue of events, periodically or immediately flushes batches to the configured
 * API endpoint, and will retry failed events according to the retry/backoff configuration. Session and user IDs
 * are now provided via the TrackingProvider context instead of making API calls.
 *
 * @param config - Optional configuration to override defaults (apiUrl, sessionId, userId, tenantSlug, optimistic, retry, batch).
 *                 Only non-obvious configuration behavior is worth noting: `optimistic` controls whether events are
 *                 queued immediately (true) or sent synchronously with a queue fallback on failure (false).
 * @returns An object with:
 *          - track(eventName, properties): enqueue or send a custom event,
 *          - trackClick(element, properties): collect DOM metadata and track a "click" event,
 *          - flush(): force an immediate flush of the queue,
 *          - getSessionId(): current session id (from context),
 *          - getUserId(): current user id (from context).
 */
export function useTracking(config: TrackingConfig = {}): TrackingHookReturn {
  const queueRef = useRef<QueuedEvent[]>([]);
  const flushTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drainTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isProcessingRef = useRef(false);

  const finalConfig = useMemo(() => {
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

      console.log(`Successfully sent ${result.enqueued} events`);
    } catch (error) {
      console.error("Failed to send events:", error);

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
      // Drain any events queued during the in-flight send.
      if (queueRef.current.length > 0) {
        // Clear any existing drain timeout
        if (drainTimeoutRef.current) {
          clearTimeout(drainTimeoutRef.current);
        }
        drainTimeoutRef.current = setTimeout(() => {
          drainTimeoutRef.current = null;
          processQueue();
        }, 0);
      }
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
      if (drainTimeoutRef.current) {
        clearTimeout(drainTimeoutRef.current);
        drainTimeoutRef.current = null;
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

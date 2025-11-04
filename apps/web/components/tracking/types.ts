/**
 * Types for the dynamic tracking system
 */

export interface TrackingEvent {
  session_id?: string | null;
  user_id?: string | null;
  tenant_id?: string | null;
  program_id?: string | null;
  name: string;
  props?: Record<string, any>;
  props_json?: Record<string, any>;
  ts?: string;
}

export interface ClickTrackingProps {
  /** Event name to track (defaults to 'click') */
  eventName?: string;
  /** Additional properties to include with the event */
  properties?: Record<string, any>;
  /** Whether to track this element (defaults to true) */
  enabled?: boolean;
  /** Custom element identifier */
  elementId?: string;
  /** Element type/role for context */
  elementType?: string;
  /** Text content of the element */
  elementText?: string;
  /** URL if this is a link */
  url?: string;
}

export interface TrackingConfig {
  /** Base URL for the events API */
  apiUrl?: string;
  /** Default session ID */
  sessionId?: string | null;
  /** Default user ID */
  userId?: string | null;
  /** Default tenant ID */
  tenantId?: string | null;
  /** Default program ID */
  programId?: string | null;
  /** Whether to enable optimistic sending */
  optimistic?: boolean;
  /** Retry configuration */
  retry?: {
    maxAttempts: number;
    delayMs: number;
    backoffMultiplier: number;
  };
  /** Batch configuration */
  batch?: {
    maxSize: number;
    flushIntervalMs: number;
  };
}

export interface TrackingHookReturn {
  /** Track a custom event */
  track: (eventName: string, properties?: Record<string, any>) => Promise<void>;
  /** Track a click event */
  trackClick: (element: HTMLElement, properties?: Record<string, any>) => Promise<void>;
  /** Flush any pending events */
  flush: () => Promise<void>;
  /** Get current session ID */
  getSessionId: () => string | null;
  /** Get current user ID */
  getUserId: () => string | null;
}

export interface QueuedEvent extends TrackingEvent {
  id: string;
  timestamp: number;
  retryCount: number;
}

import { MetricsEvent } from "@boost/types";
import { Session } from "next-auth";

/**
 * Narrow, stable error codes you can match on client & server.
 * Keep this list small and semantically meaningful.
 */
export enum ErrorCode {
  BAD_REQUEST = "BAD_REQUEST",
  UNAUTHORIZED = "UNAUTHORIZED",
  FORBIDDEN = "FORBIDDEN",
  NOT_FOUND = "NOT_FOUND",
  CONFLICT = "CONFLICT",
  RATE_LIMITED = "RATE_LIMITED",
  VALIDATION = "VALIDATION",
  DEPENDENCY = "DEPENDENCY",
  TIMEOUT = "TIMEOUT",
  UNAVAILABLE = "UNAVAILABLE",
  INTERNAL = "INTERNAL",
}

/**
 * Client-safe error payload (serializable, safe).
 * Use this shape for UI and API responses.
 */
export type ClientError = {
  code: ErrorCode;
  /** Safe message for users; never internals. */
  message: string;
  /** Optional correlation id to help support debug without leaking details. */
  correlationId?: string;
  /** Optional per-field errors for forms. */
  fieldErrors?: Record<string, string>;
  /** Optional HTTP-ish status for UI logic (no routing). */
  status?: number;
};

/** Server-only, non-serializable helpers for metrics/logging */
export type MetricEmitter = (e: {
  name: string;
  count?: number; // defaults to 1
  durationMs?: number;
  tags?: Record<string, string | number | boolean | null | undefined>;
}) => void;

export type ServerLogger = (entry: Record<string, unknown>) => void;

/**
 * Internal error (server-only shape). Do NOT return this directly.
 * Use AppError.finalize(...) to create a client-safe Err instead.
 */
export type InternalError = {
  code: ErrorCode;
  /** Human-readable context for logs (safeMessage is for clients). */
  message: string;
  status: number;
  safeMessage?: string;
  correlationId: string;
  fieldErrors?: Record<string, string>;

  // Server-only context for logs/metrics (never sent to client)
  tags?: Record<string, string | number | boolean | null | undefined>;
  details?: unknown;
  cause?: unknown;
  stack?: string;

  // Optional immediate side-effects
  metricName?: string;
};

/** Success result envelope */
export type Ok<T> = { ok: true; data: T; meta?: Record<string, unknown> };
/** Error result envelope */
export type Err = { ok: false; error: ClientError; meta?: Record<string, unknown> };
/** Unified result type */
export type Result<T> = Ok<T> | Err;

export type FinalizeResponseOptions = {
  emitMetric?: (event: Omit<MetricsEvent, "id">) => Promise<void>;
  metricName: string;
  correlationId: string;
  meta?: Record<string, unknown> & { startedAt: Date };
  tags?: Record<string, string | number | boolean | null | undefined>;
  durationMs?: number;
  session?: Session | null;
  /** Sanitized params for metrics only (not included in client response) */
  sanitizedParams?: Record<string, unknown>;
};

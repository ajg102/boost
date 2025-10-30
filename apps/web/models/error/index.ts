import { NextRequest } from "next/server";
import { ZodError } from "zod";
import {
  ClientError,
  Err,
  ErrorCode,
  InternalError,
  MetricEmitter,
  Ok,
  ServerLogger,
} from "./types";

/**
 * Create a stable success envelope containing the provided payload and optional metadata.
 *
 * @param data - The success payload
 * @param meta - Optional metadata to include in the envelope
 * @returns An Ok envelope with `ok: true`, the provided `data`, and optional `meta`
 */
export function ok<T>(data: T, meta?: Record<string, unknown>): Ok<T> {
  return { ok: true, data, meta };
}

/**
 * Create a fully populated InternalError using provided fields and sensible defaults.
 *
 * Infers `status` from `code` when not provided, derives a non-sensitive `safeMessage`
 * from the resolved `status` when not provided, and prefers `cause.stack` for `stack`
 * when available. Preserves provided metadata (`correlationId`, `fieldErrors`, `tags`,
 * `details`, `cause`, `metricName`).
 *
 * @param init - Partial InternalError init; must include `code` and `message`. Other fields are optional and may be defaulted.
 * @returns An InternalError object containing `code`, `message`, `status`, `safeMessage`, `correlationId`, `fieldErrors`, `tags`, `details`, `cause`, `stack`, and `metricName`.
 */
export function makeError(
  init: Partial<InternalError> & Pick<InternalError, "code" | "message">
): InternalError {
  const status = init.status ?? defaultStatusForCode(init.code);
  const stack =
    typeof init.cause === "object" && init.cause && "stack" in (init.cause as any)
      ? String((init.cause as any).stack)
      : init.stack;
  return {
    code: init.code,
    message: init.message,
    status,
    safeMessage: init.safeMessage ?? defaultSafeMessage(status),
    correlationId: init.correlationId,
    fieldErrors: init.fieldErrors,
    tags: init.tags,
    details: init.details,
    cause: init.cause,
    stack,
    metricName: init.metricName,
  };
}

/**
 * Produce a client-safe error payload from an InternalError.
 *
 * @param opts.includeCorrelationId - If true, include the internal error's correlationId in the returned payload.
 * @returns A ClientError with `code`, `status`, `message`, and `fieldErrors`. The `correlationId` is included only when `opts.includeCorrelationId` is true; otherwise it is `undefined`.
 */
export function toClientError(
  e: InternalError,
  opts?: { includeCorrelationId?: boolean }
): ClientError {
  return {
    code: e.code,
    message: e.safeMessage ?? defaultSafeMessage(e.status),
    status: e.status,
    correlationId: opts?.includeCorrelationId ? e.correlationId : undefined,
    fieldErrors: e.fieldErrors,
  };
}

/**
 * Convert an InternalError into a client-safe Err envelope and optionally emit a metric and a structured server log.
 *
 * @param e - The internal error to finalize
 * @param options.emitMetric - Optional metric emitter to record an error metric
 * @param options.logger - Optional server logger to use for structured logging
 * @param options.includeCorrelationId - If true, include the error's correlationId in the client-facing payload
 * @param options.meta - Optional metadata to attach to the returned Err envelope
 * @returns An Err envelope with `ok: false`, a client-safe error payload (code, status, safe message, and optional correlationId), and the provided `meta` when present
 */
export function finalizeErr(
  e: InternalError,
  options?: {
    emitMetric?: MetricEmitter;
    logger?: ServerLogger;
    includeCorrelationId?: boolean;
    meta?: Record<string, unknown>;
  }
): Err {
  // Metrics
  if (options?.emitMetric) {
    options.emitMetric({
      name: e.metricName ?? `action.error.${e.code.toLowerCase()}`,
      count: 1,
      tags: {
        code: e.code,
        status: e.status,
        ...(e.tags ?? {}),
        correlationId: e.correlationId,
      },
    });
  }

  const logger = require("@boost/logger").logger;

  // Structured log (no secrets to client)
  logger.error({
    level: "error",
    code: e.code,
    status: e.status,
    message: e.message,
    safeMessage: e.safeMessage,
    correlationId: e.correlationId,
    tags: e.tags,
    details: e.details,
    cause: serializeUnknown(e.cause),
    stack: e.stack,
  });

  return {
    ok: false,
    error: toClientError(e, { includeCorrelationId: options?.includeCorrelationId }),
    meta: options?.meta,
  };
}

/**
 * Create an InternalError representing a validation failure derived from a ZodError.
 *
 * The returned InternalError has code `VALIDATION`, status `422`, `fieldErrors`
 * mapping field paths to messages, `details.zodIssues` containing the original Zod issues,
 * and `cause` set to the provided ZodError.
 *
 * @param zerr - The ZodError to convert
 * @param ctx - Optional context to attach to the error:
 *   - `message`: developer-facing log message
 *   - `safeMessage`: client-facing message
 *   - `correlationId`: id to trace this error across systems
 *   - `tags`: arbitrary metadata
 * @returns The constructed InternalError representing the validation failure
 */
export function fromZodError(
  zerr: ZodError,
  ctx?: {
    message?: string; // log message
    safeMessage?: string; // message for client
    correlationId?: string;
    tags?: Record<string, unknown>;
  }
): InternalError {
  const fieldErrors: Record<string, string> = {};
  for (const issue of zerr.issues) {
    const path = issue.path.join(".") || "_";
    fieldErrors[path] = issue.message;
  }
  return makeError({
    code: ErrorCode.VALIDATION,
    message: ctx?.message ?? "Validation failed",
    safeMessage: ctx?.safeMessage ?? "Please correct the highlighted fields.",
    status: 422,
    correlationId: ctx?.correlationId,
    fieldErrors,
    tags: ctx?.tags as any,
    details: { zodIssues: zerr.issues },
    cause: zerr,
  });
}

/**
 * Create an Ok envelope for `data`, optionally emitting a success metric.
 *
 * If `options.emitMetric` is provided a metric will be emitted (uses `options.metricName` or `"action.success"`).
 *
 * @param data - The payload to include in the Ok envelope
 * @param options - Optional settings for metric emission and envelope meta
 * @returns An Ok envelope containing `data` and optional `meta`
 */
export function finalizeOk<T>(
  data: T,
  options?: {
    emitMetric?: MetricEmitter;
    metricName?: string;
    meta?: Record<string, unknown>;
    tags?: Record<string, string | number | boolean | null | undefined>;
    durationMs?: number;
  }
): Ok<T> {
  if (options?.emitMetric) {
    options.emitMetric({
      name: options.metricName ?? "action.success",
      count: 1,
      durationMs: options.durationMs,
      tags: options.tags,
    });
  }
  return ok(data, options?.meta);
}

/**
 * Map an ErrorCode to its default HTTP-like status code.
 *
 * @param code - The ErrorCode to map
 * @returns The HTTP status code associated with `code` (e.g., BAD_REQUEST → 400, VALIDATION → 422); returns 500 for unrecognized codes
 */
function defaultStatusForCode(code: ErrorCode): number {
  switch (code) {
    case ErrorCode.BAD_REQUEST:
      return 400;
    case ErrorCode.UNAUTHORIZED:
      return 401;
    case ErrorCode.FORBIDDEN:
      return 403;
    case ErrorCode.NOT_FOUND:
      return 404;
    case ErrorCode.CONFLICT:
      return 409;
    case ErrorCode.VALIDATION:
      return 422;
    case ErrorCode.RATE_LIMITED:
      return 429;
    case ErrorCode.TIMEOUT:
      return 504;
    case ErrorCode.UNAVAILABLE:
      return 503;
    case ErrorCode.DEPENDENCY:
      return 502;
    default:
      return 500;
  }
}

/**
 * Return a user-facing, non-sensitive message appropriate for an HTTP-like status code.
 *
 * @param status - The numeric HTTP-like status code used to determine the safe message
 * @returns A non-sensitive, user-facing message corresponding to `status`
 */
function defaultSafeMessage(status: number): string {
  if (status === 422) return "Some inputs look off. Please review and try again.";
  if (status >= 500) return "Something went wrong. Please try again.";
  if (status === 404) return "We couldn’t find what you’re looking for.";
  if (status === 403) return "You don’t have access to perform this action.";
  if (status === 401) return "You need to sign in to continue.";
  return "Request could not be completed.";
}

/**
 * Produce a safe, loggable representation of an unknown value.
 *
 * @param u - The value to serialize for logging or metrics
 * @returns If `u` is an `Error`, an object with `name`, `message`, and `stack`; otherwise a JSON-compatible value when possible, or `String(u)` as a fallback.
 */
function serializeUnknown(u: unknown) {
  if (u instanceof Error) {
    return { name: u.name, message: u.message, stack: u.stack };
  }
  try {
    return JSON.parse(JSON.stringify(u));
  } catch {
    return String(u);
  }
}

// ===============================
// Class-based error model (public)
// ===============================

type AppErrorInit = Partial<InternalError> & Pick<InternalError, "code" | "message">;

export class AppError {
  private internal: InternalError;

  constructor(init: AppErrorInit) {
    // Delegate defaulting to makeError to avoid duplication
    this.internal = makeError(init);
  }

  /** Create a 400 BAD_REQUEST error */
  static badRequest(message: string, init: Omit<AppErrorInit, "code" | "message"> = {}) {
    return new AppError({ code: ErrorCode.BAD_REQUEST, message, ...init });
  }
  /** Create a 401 UNAUTHORIZED error */
  static unauthorized(
    message: string = "Unauthorized",
    init: Omit<AppErrorInit, "code" | "message"> = {}
  ) {
    return new AppError({ code: ErrorCode.UNAUTHORIZED, message, ...init });
  }
  /** Create a 403 FORBIDDEN error */
  static forbidden(
    message: string = "Forbidden",
    init: Omit<AppErrorInit, "code" | "message"> = {}
  ) {
    return new AppError({ code: ErrorCode.FORBIDDEN, message, ...init });
  }
  /** Create a 404 NOT_FOUND error */
  static notFound(
    message: string = "Not found",
    init: Omit<AppErrorInit, "code" | "message"> = {}
  ) {
    return new AppError({ code: ErrorCode.NOT_FOUND, message, ...init });
  }
  /** Create a 409 CONFLICT error */
  static conflict(message: string = "Conflict", init: Omit<AppErrorInit, "code" | "message"> = {}) {
    return new AppError({ code: ErrorCode.CONFLICT, message, ...init });
  }
  /** Create a 429 RATE_LIMITED error */
  static rateLimited(
    message: string = "Too many requests",
    init: Omit<AppErrorInit, "code" | "message"> = {}
  ) {
    return new AppError({ code: ErrorCode.RATE_LIMITED, message, ...init });
  }
  /** Create a 502 DEPENDENCY error */
  static dependency(
    message: string = "Upstream dependency error",
    init: Omit<AppErrorInit, "code" | "message"> = {}
  ) {
    return new AppError({ code: ErrorCode.DEPENDENCY, message, ...init });
  }
  /** Create a 503 UNAVAILABLE error */
  static unavailable(
    message: string = "Service unavailable",
    init: Omit<AppErrorInit, "code" | "message"> = {}
  ) {
    return new AppError({ code: ErrorCode.UNAVAILABLE, message, ...init });
  }
  /** Create a 504 TIMEOUT error */
  static timeout(
    message: string = "Request timed out",
    init: Omit<AppErrorInit, "code" | "message"> = {}
  ) {
    return new AppError({ code: ErrorCode.TIMEOUT, message, ...init });
  }
  /** Create a 500 INTERNAL error */
  static internal(
    message: string = "Internal error",
    init: Omit<AppErrorInit, "code" | "message"> = {}
  ) {
    return new AppError({ code: ErrorCode.INTERNAL, message, ...init });
  }
  /** Create a 422 VALIDATION error with per-field messages */
  static validation(
    fieldErrors: Record<string, string>,
    init: Omit<AppErrorInit, "code" | "message"> = {}
  ) {
    return new AppError({
      code: ErrorCode.VALIDATION,
      message: "Validation failed",
      fieldErrors,
      status: 422,
      ...init,
    });
  }
  /** Create a VALIDATION error from a ZodError */
  static fromZod(
    zerr: ZodError,
    ctx?: {
      message?: string;
      safeMessage?: string;
      correlationId?: string;
      tags?: Record<string, unknown>;
    }
  ) {
    return new AppError(fromZodError(zerr, ctx));
  }

  /** Create a database constraint error from a PostgreSQL error */
  static fromDatabaseError(
    error: unknown,
    ctx?: {
      message?: string;
      safeMessage?: string;
      correlationId?: string;
      tags?: Record<string, string | number | boolean | null | undefined>;
    }
  ) {
    if (!error || typeof error !== "object" || !("code" in error)) {
      return AppError.internal("Database error", { cause: error, ...ctx });
    }

    const dbError = error as any;

    // Try to use the specific constraint handler first
    if (["23505", "23503", "23514", "23502", "23P01"].includes(dbError.code)) {
      try {
        const { handleDatabaseConstraintError } = require("./db-constraints");
        handleDatabaseConstraintError(error);
      } catch (constraintError) {
        // If the constraint handler throws an AppError, return it
        if (constraintError instanceof AppError) {
          return constraintError.withCorrelationId(ctx?.correlationId).withTags(ctx?.tags);
        }
        // If it's some other error, fall through to generic handling
      }
    }

    // Fallback to generic database error handling
    const constraint = dbError.constraint;
    const detail = dbError.detail || "";

    return AppError.internal(ctx?.message || "Database operation failed", {
      safeMessage: ctx?.safeMessage || "Something went wrong. Please try again.",
      details: { code: dbError.code, constraint, detail },
      cause: error,
      ...ctx,
    });
  }

  /** Attach a correlation id (propagated to client when configured) */
  withCorrelationId(correlationId?: string) {
    if (correlationId) this.internal.correlationId = correlationId;
    return this;
  }

  /** Merge additional tags for metrics/logs */
  withTags(tags?: Record<string, string | number | boolean | null | undefined>) {
    if (tags) this.internal.tags = { ...(this.internal.tags ?? {}), ...tags } as any;
    return this;
  }

  /** Set a metric name for error events */
  withMetric(metricName?: string) {
    if (metricName) this.internal.metricName = metricName;
    return this;
  }

  /** Return the internal server-only error representation */
  toInternal(): InternalError {
    return this.internal;
  }

  /** Return a client-safe error shape */
  toClient(includeCorrelationId = false): ClientError {
    return toClientError(this.internal, { includeCorrelationId });
  }

  /** Finalize to a client Err and optionally emit metrics/logs */
  finalize(options?: {
    emitMetric?: MetricEmitter;
    logger?: ServerLogger;
    includeCorrelationId?: boolean;
    meta?: Record<string, unknown>;
  }): Err {
    return finalizeErr(this.internal, options);
  }

  /** Convert to a Next.js Response with proper error handling */
  toResponse(): Response {
    const internal = this.toInternal();
    const err = finalizeErr(internal, {
      includeCorrelationId: true,
    });

    return new Response(JSON.stringify(err), {
      status: internal.status ?? 400,
      headers: {
        "Content-Type": "application/json",
        ...(internal.correlationId && { "x-request-id": internal.correlationId }),
      },
    });
  }
}

/**
 * Normalize an unknown value into an AppError.
 *
 * Converts an existing AppError through, maps a ZodError to a validation AppError,
 * accepts objects shaped like an InternalError as-is, and otherwise produces an
 * internal AppError whose cause is the original value.
 *
 * @param err - The value to normalize into an AppError
 * @param init - Optional AppError initialization fields to merge (excluding `code` and `message`)
 * @returns An AppError representing the provided `err`
 */
export function fromUnknown(err: unknown, init?: Omit<AppErrorInit, "code" | "message">): AppError {
  if (err instanceof AppError) {
    return err;
  }
  if (err instanceof ZodError) {
    return AppError.fromZod(err, init as any);
  }
  if (
    err &&
    typeof err === "object" &&
    "code" in (err as any) &&
    "message" in (err as any) &&
    "status" in (err as any)
  ) {
    return new AppError(err as InternalError as any);
  }
  const message = err instanceof Error ? err.message : "Unexpected error";
  return AppError.internal(message, { cause: err, ...(init ?? {}) });
}

// =====================================
// Safe server action / handler utilities
// =====================================

type SafeActionOptions = {
  emitMetric?: MetricEmitter;
  logger?: ServerLogger;
  includeCorrelationId?: boolean;
  onError?: (e: InternalError) => void;
  metricNameSuccess?: string;
  tags?: Record<string, string | number | boolean | null | undefined>;
};

type SafeApiRouteOptions = {
  emitMetric?: MetricEmitter;
  logger?: ServerLogger;
  includeCorrelationId?: boolean;
  onError?: (e: InternalError) => void;
  metricNameSuccess?: string;
  tags?: Record<string, string | number | boolean | null | undefined>;
  successStatus?: number;
  errorStatus?: number;
};

/**
 * Execute a server-side action safely and produce a standardized Ok or Err envelope.
 *
 * Preserves Next.js control-flow errors (redirect / not-found) by rethrowing them;
 * converts other thrown values into an AppError/Err and optionally emits metrics, logs, alerts, and calls `options.onError`.
 *
 * @param handler - Async function that performs the action; may return a value or an `AppError`
 * @param options - Optional hooks and flags (metrics emitter, logger, includeCorrelationId, onError, metricNameSuccess, tags)
 * @returns `Ok<T>` when the action succeeds, or `Err` when an error is converted and finalized
 */
export async function safeAction<T>(
  handler: () => Promise<T | AppError>,
  options?: SafeActionOptions
): Promise<Ok<T> | Err> {
  const startedAt = Date.now();

  // Get correlation id from headers if available (server-only)
  let correlationId: string | undefined;
  try {
    const mod = await import("next/headers");
    const maybeHeaders: any = (mod as any).headers?.();
    if (maybeHeaders) {
      if (typeof maybeHeaders.then === "function") {
        const hdrs = await maybeHeaders;
        correlationId = hdrs?.get?.("x-request-id") ?? undefined;
      } else {
        correlationId = maybeHeaders?.get?.("x-request-id") ?? undefined;
      }
    }
  } catch {
    // ignore if not in a server action context
  }

  try {
    const data = await handler();
    const durationMs = Date.now() - startedAt;
    if (data instanceof AppError) {
      return finalizeErr(data.toInternal(), {
        emitMetric: options?.emitMetric,
        logger: options?.logger,
        includeCorrelationId: options?.includeCorrelationId ?? true,
        meta: { durationMs },
      });
    }

    return finalizeOk(data, {
      emitMetric: options?.emitMetric,
      metricName: options?.metricNameSuccess ?? "action.success",
      durationMs,
      tags: { ...(options?.tags ?? {}), correlationId },
    });
  } catch (e) {
    // temp log the error
    console.error("safeAction error", e);
    // Allow Next.js control-flow errors to bubble (redirect/notFound)
    try {
      const mod = await import("next/dist/client/components/redirect");
      if ((mod as any).isRedirectError?.(e)) {
        throw e;
      }
    } catch {}
    try {
      const mod = await import("next/dist/client/components/not-found");
      if ((mod as any).isNotFoundError?.(e)) {
        throw e;
      }
    } catch {}
    // Fallback: detect by digest prefix when helpers are unavailable
    if (
      e &&
      typeof e === "object" &&
      typeof (e as any).digest === "string" &&
      (((e as any).digest as string).startsWith("NEXT_REDIRECT") ||
        ((e as any).digest as string).startsWith("NEXT_NOT_FOUND"))
    ) {
      throw e;
    }

    let appErr = fromUnknown(e).withCorrelationId(correlationId);

    // Check if this is a database error that we can handle with specific constraint messages
    if (
      appErr.toInternal().code === ErrorCode.INTERNAL &&
      e &&
      typeof e === "object" &&
      "code" in e
    ) {
      const dbError = e as any;
      // If it's a PostgreSQL error code, try to use the specific constraint handler
      if (["23505", "23503", "23514", "23502", "23P01"].includes(dbError.code)) {
        try {
          const { handleDatabaseConstraintError } = await import("./db-constraints");
          handleDatabaseConstraintError(e);
        } catch {
          // If the constraint handler fails, fall back to the generic database error handler
          appErr = AppError.fromDatabaseError(e, { correlationId });
        }
      }
    }

    // At this point, alert Alex

    const internal = appErr.toInternal();
    // Send email alert for unhandled exceptions
    try {
      if (internal.status >= 500) {
        const { getAlertService } = await import("services/alerting/sns-alert-service");
        const alertService = getAlertService();
        void alertService
          .sendErrorAlert({
            message: internal.message,
            stack: internal.stack,
            correlationId: internal.correlationId,
            metadata: {
              code: internal.code,
              status: internal.status,
              tags: internal.tags,
            },
          })
          .catch((alertError) => {
            console.error("Failed to send error alert:", alertError);
          });
      }
    } catch (alertError) {
      console.error("Failed to send error alert:", alertError);
      // Don't throw here to avoid masking the original error
    }
    options?.onError?.(internal);
    return finalizeErr(internal, {
      emitMetric: options?.emitMetric,
      logger: options?.logger,
      includeCorrelationId: options?.includeCorrelationId ?? true,
      meta: { durationMs: Date.now() - startedAt },
    });
  }
}

/**
 * Safely execute a Next.js API route handler and return a JSON HTTP Response.
 *
 * @param request - The incoming NextRequest; `x-request-id` will be read and echoed back if present
 * @param handler - Handler that returns either a successful value or an AppError
 * @param options - Runtime options for metrics, logging, status overrides, and error hooks
 * @returns A Response containing a JSON success envelope (`{ ok: true, data }`) on success or a client-safe error envelope on failure; the `x-request-id` header is included in the response when present on the request
 */
export async function safeApiRoute<T>(
  request: NextRequest,
  handler: (req: NextRequest) => Promise<T | AppError>,
  options?: SafeApiRouteOptions
): Promise<Response> {
  const startedAt = Date.now();

  // Get correlation id from request headers
  const correlationId = request.headers.get("x-request-id") ?? undefined;

  try {
    const data = await handler(request);
    const durationMs = Date.now() - startedAt;

    if (data instanceof AppError) {
      const internal = data.toInternal();
      options?.onError?.(internal);
      const err = finalizeErr(internal, {
        emitMetric: options?.emitMetric,
        logger: options?.logger,
        includeCorrelationId: options?.includeCorrelationId ?? true,
        meta: { durationMs },
      });

      return new Response(JSON.stringify(err), {
        status: internal.status ?? options?.errorStatus ?? 400,
        headers: {
          "Content-Type": "application/json",
          ...(correlationId && { "x-request-id": correlationId }),
        },
      });
    }

    // Success case
    finalizeOk(data, {
      emitMetric: options?.emitMetric,
      metricName: options?.metricNameSuccess ?? "api.success",
      durationMs,
      tags: { ...(options?.tags ?? {}), correlationId },
    });

    return new Response(JSON.stringify({ ok: true, data }), {
      status: options?.successStatus ?? 200,
      headers: {
        "Content-Type": "application/json",
        ...(correlationId && { "x-request-id": correlationId }),
      },
    });
  } catch (e) {
    // Allow Next.js control-flow errors to bubble (redirect/notFound)
    try {
      const mod = await import("next/dist/client/components/redirect");
      if ((mod as any).isRedirectError?.(e)) {
        throw e;
      }
    } catch {}
    try {
      const mod = await import("next/dist/client/components/not-found");
      if ((mod as any).isNotFoundError?.(e)) {
        throw e;
      }
    } catch {}
    // Fallback: detect by digest prefix when helpers are unavailable
    if (
      e &&
      typeof e === "object" &&
      typeof (e as any).digest === "string" &&
      (((e as any).digest as string).startsWith("NEXT_REDIRECT") ||
        ((e as any).digest as string).startsWith("NEXT_NOT_FOUND"))
    ) {
      throw e;
    }

    let appErr = fromUnknown(e).withCorrelationId(correlationId);

    // Check if this is a database error that we can handle with specific constraint messages
    if (
      appErr.toInternal().code === ErrorCode.INTERNAL &&
      e &&
      typeof e === "object" &&
      "code" in e
    ) {
      const dbError = e as any;
      // If it's a PostgreSQL error code, try to use the specific constraint handler
      if (["23505", "23503", "23514", "23502", "23P01"].includes(dbError.code)) {
        try {
          const { handleDatabaseConstraintError } = await import("./db-constraints");
          handleDatabaseConstraintError(e);
        } catch {
          // If the constraint handler fails, fall back to the generic database error handler
          appErr = AppError.fromDatabaseError(e, { correlationId });
        }
      }
    }

    const internal = appErr.toInternal();
    // Now we don't know what to do with the error, so we need to send an email alert

    try {
      if (internal.status >= 500) {
        const { getAlertService } = await import("services/alerting/sns-alert-service");
        const alertService = getAlertService();
        const internal = appErr.toInternal();
        void alertService
          .sendErrorAlert({
            message: internal.message,
            stack: internal.stack,
            correlationId: internal.correlationId,
            metadata: {
              code: internal.code,
              status: internal.status,
              tags: internal.tags,
              route: "api",
            },
          })
          .catch((alertError) => {
            console.error("Failed to send error alert:", alertError);
          });
      }
    } catch (alertError) {
      console.error("Failed to send error alert:", alertError);
      // Don't throw here to avoid masking the original error
    }
    options?.onError?.(internal);
    const err = finalizeErr(internal, {
      emitMetric: options?.emitMetric,
      logger: options?.logger,
      includeCorrelationId: options?.includeCorrelationId ?? true,
      meta: { durationMs: Date.now() - startedAt },
    });

    return new Response(JSON.stringify(err), {
      status: internal.status ?? options?.errorStatus ?? 500,
      headers: {
        "Content-Type": "application/json",
        ...(correlationId && { "x-request-id": correlationId }),
      },
    });
  }
}

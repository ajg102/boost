import removePII from "@coffeeandfun/remove-pii";
import { Session } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { v4 } from "uuid";
import { ZodError } from "zod";
import emitMetric from "./emitMetric";
import { finalizeErr } from "./finalizeErr";
import { finalizeOk } from "./finalizeOk";
import handleNextRedirect from "./handleNextRedirect";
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
 * Attempts to repair JSON that has been broken by removePII replacing values
 * with unquoted replacement strings like [zip code removed].
 *
 * This function tries to quote unquoted replacement patterns to make them valid JSON strings.
 */
function repairSanitizedJson(jsonString: string): string {
  // Pattern to match unquoted replacement strings like [zip code removed], [email removed], etc.
  // This matches text in square brackets that appears where a JSON value should be
  // We look for patterns like :[text removed] or ,[text removed] to ensure we're matching values, not keys
  const unquotedReplacementPattern = /([:,]\s*)(\[[^\]]*removed[^\]]*\])/g;

  // Replace unquoted replacement patterns with properly quoted JSON strings
  // Common patterns: [zip code removed], [email removed], [phone removed], etc.
  return jsonString.replace(unquotedReplacementPattern, (match, prefix, replacement) => {
    // Quote the replacement string
    return prefix + JSON.stringify(replacement);
  });
}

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
    correlationId: init.correlationId ?? v4(),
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
 * Provide a user-facing, non-sensitive message appropriate for an HTTP-like status code.
 *
 * @param status - The HTTP-like numeric status code used to select the message
 * @returns A non-sensitive, user-facing message appropriate for `status`
 */
function defaultSafeMessage(status: number): string {
  if (status === 422) return "Some inputs look off. Please review and try again.";
  if (status === 409) return "A conflicting resource or action already exists.";
  if (status === 404) return "We couldn’t find what you’re looking for.";
  if (status === 403) return "You don’t have access to perform this action.";
  if (status === 401) return "You need to sign in to continue.";
  if (status === 429) return "Too many requests — please slow down and try again.";
  if (status === 502) return "A service your request depends on is currently unavailable.";
  if (status === 503) return "Service is temporarily unavailable. Please try again later.";
  if (status === 504) return "The request took too long. Please try again.";
  if (status >= 500) return "Something went wrong. Please try again.";
  if (status === 400) return "The request could not be understood. Please check your input.";
  return "Request could not be completed.";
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
    return finalizeErr(this.internal, {
      metricName: this.internal.metricName || "unknown.error",
      correlationId: this.internal.correlationId,
      emitMetric: emitMetric,
    });
  }

  /** Convert to a Next.js Response with proper error handling */
  toResponse(): Response {
    const internal = this.toInternal();
    const err = finalizeErr(internal, {
      correlationId: internal.correlationId,
      metricName: this.internal.metricName || "unknown.error",
      emitMetric: emitMetric,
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
  logger?: ServerLogger;
  includeCorrelationId?: boolean;
  onError?: (e: InternalError) => void;
  metricName?: string;
  tags?: Record<string, string | number | boolean | null | undefined>;
  params?: Record<string, unknown>;
  session?: Session | null;
};

type SafeApiRouteOptions = {
  logger?: ServerLogger;
  includeCorrelationId?: boolean;
  onError?: (e: InternalError) => void;
  metricName?: string;
  tags?: Record<string, string | number | boolean | null | undefined>;
  successStatus?: number;
  errorStatus?: number;
  session?: Session | null;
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

  const correlationId = v4();

  // Sanitize params for metrics only (not included in client response)
  let sanitizedParams = {};
  try {
    const params = removePII(JSON.stringify(options?.params ?? {}));
    sanitizedParams = JSON.parse(params);
  } catch (parseError) {
    // If removePII returns invalid JSON, try to repair it
    try {
      const params = removePII(JSON.stringify(options?.params ?? {}));
      const repairedJson = repairSanitizedJson(params);
      sanitizedParams = JSON.parse(repairedJson);
    } catch (repairError) {
      // If repair also fails, fall back to empty object
      // Log the error for debugging
      console.error("Failed to parse sanitized params JSON:", parseError);
      console.error("Failed to repair sanitized params JSON:", repairError);
      sanitizedParams = {};
    }
  }

  const baseOptions = {
    emitMetric: emitMetric,
    tags: { ...(options?.tags ?? {}), correlationId },
    session: options?.session,
    metricName: options?.metricName ? `${options.metricName}` : "action",
    correlationId,
    meta: {},
    sanitizedParams,
  };

  try {
    const data = await handler();
    const durationMs = Date.now() - startedAt;
    if (data instanceof AppError) {
      return finalizeErr(data.toInternal(), {
        ...baseOptions,
        metricName: baseOptions.metricName + ".error",
        durationMs,
        meta: { ...baseOptions.meta, startedAt: new Date(startedAt) },
      });
    }

    return finalizeOk(data, {
      ...baseOptions,
      metricName: baseOptions.metricName + ".ok",
      durationMs,
      meta: { ...baseOptions.meta, startedAt: new Date(startedAt) },
    });
  } catch (e) {
    // Check if this is a Next.js control-flow error (redirect/notFound)
    const { isRedirect, error } = await handleNextRedirect(e);

    if (isRedirect) {
      // Emit metrics before rethrowing redirect
      const durationMs = Date.now() - startedAt;
      finalizeOk(null, {
        ...baseOptions,
        metricName: baseOptions.metricName + ".redirect",
        durationMs,
        meta: { ...baseOptions.meta, startedAt: new Date(startedAt) },
      });
      // Allow Next.js control-flow errors to bubble (redirect/notFound)
      throw error;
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
      ...baseOptions,
      metricName: baseOptions.metricName + ".error",
      durationMs: Date.now() - startedAt,
      meta: { ...baseOptions.meta, startedAt: new Date(startedAt) },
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
  const correlationId = request.headers.get("x-request-id") ?? v4();

  const baseOptions = {
    emitMetric: emitMetric,
    tags: { ...(options?.tags ?? {}), correlationId },
    session: options?.session,
    metricName: options?.metricName ? `${options.metricName}` : "api",
    correlationId,
    meta: {},
  };

  try {
    const data = await handler(request);
    const durationMs = Date.now() - startedAt;

    if (data instanceof AppError) {
      const internal = data.toInternal();
      options?.onError?.(internal);
      const err = finalizeErr(internal, {
        ...baseOptions,
        metricName: baseOptions.metricName + ".error",
        durationMs: Date.now() - startedAt,
        meta: { ...baseOptions.meta, startedAt: new Date(startedAt) },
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
      ...baseOptions,
      metricName: baseOptions.metricName + ".ok",
      durationMs,
      meta: { ...baseOptions.meta, startedAt: new Date(startedAt) },
    });

    if (data instanceof NextResponse || data instanceof Response) {
      return data;
    }

    return new Response(JSON.stringify({ ok: true, data }), {
      status: options?.successStatus ?? 200,
      headers: {
        "Content-Type": "application/json",
        ...(correlationId && { "x-request-id": correlationId }),
      },
    });
  } catch (e) {
    // Check if this is a Next.js control-flow error (redirect/notFound)
    const { isRedirect, error } = await handleNextRedirect(e);

    if (isRedirect) {
      // Emit metrics before rethrowing redirect
      const durationMs = Date.now() - startedAt;
      finalizeOk(null, {
        ...baseOptions,
        metricName: baseOptions.metricName + ".redirect",
        durationMs,
        meta: { startedAt: new Date(startedAt) },
      });
      // Allow Next.js control-flow errors to bubble (redirect/notFound)
      throw error;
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
      ...baseOptions,
      metricName: baseOptions.metricName + ".error",
      durationMs: Date.now() - startedAt,
      meta: { ...baseOptions.meta, startedAt: new Date(startedAt) },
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

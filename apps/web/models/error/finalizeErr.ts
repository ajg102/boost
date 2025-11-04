import { ProgramId, TenantId } from "@boost/types";
import { toClientError } from ".";
import { Err, FinalizeResponseOptions, InternalError } from "./types";

const DEFAULT_TENANT_ID = "00000000-0000-0000-0000-000000000000" as TenantId;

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
export function finalizeErr(e: InternalError, options?: FinalizeResponseOptions): Err {
  // Metrics
  if (options?.emitMetric) {
    options
      .emitMetric({
        name: options.metricName,
        props: {
          ...(options.tags ?? {}),
          ...(options.meta ?? {}),
          durationMs: options.durationMs,
        },
        program_id: (options.meta?.program_id ?? null) as ProgramId | null,
        user_id: options.session?.user?.id ?? null,
        correlation_id: options.correlationId,
        request_id: options.correlationId,
        tenant_id: (options.meta?.tenant_id ?? DEFAULT_TENANT_ID) as TenantId,
        ts: options.meta?.startedAt ?? new Date(),
      })
      .catch((e) => {
        console.error("Failed to emit metric:", e);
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
    error: toClientError(e, { includeCorrelationId: true }),
    meta: options?.meta,
  };
}

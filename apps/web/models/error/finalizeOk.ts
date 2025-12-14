import { ProgramId, TenantId } from "@boost/types";
import { ok } from "./index";
import { FinalizeResponseOptions, Ok } from "./types";

const DEFAULT_TENANT_ID = "00000000-0000-0000-0000-000000000000" as TenantId;

/**
 * Create an Ok envelope for `data`, optionally emitting a success metric.
 *
 * If `options.emitMetric` is provided a metric will be emitted (uses `options.metricName` or `"action.success"`).
 *
 * @param data - The payload to include in the Ok envelope
 * @param options - Optional settings for metric emission and envelope meta
 * @returns An Ok envelope containing `data` and optional `meta`
 */
export function finalizeOk<T>(data: T, options?: FinalizeResponseOptions): Ok<T> {
  if (options?.emitMetric) {
    // Normalize tenant_id: check both snake_case and camelCase, fallback to empty uuid
    const tenantId =
      (options.meta?.tenant_id as TenantId | undefined) ??
      (options.meta?.tenantId as TenantId | undefined) ??
      DEFAULT_TENANT_ID;

    // Normalize program_id: check both snake_case and camelCase, fallback to null
    const programId =
      (options.meta?.program_id as ProgramId | undefined) ??
      (options.meta?.programId as ProgramId | undefined) ??
      null;

    try {
      const emitPromise = options.emitMetric({
        name: options.metricName,
        props: {
          ...options.tags,
          ...options.meta,
          ...(options.sanitizedParams ?? {}),
          durationMs: options.durationMs,
        },
        program_id: programId,
        user_id: options.session?.user?.id ?? null,
        correlation_id: options.correlationId,
        request_id: options.correlationId,
        tenant_id: tenantId,
        ts: options.meta?.startedAt ?? new Date(),
      });

      void emitPromise.catch((e) => {
        console.error("Failed to emit metric:", e);
      });
    } catch (e) {
      console.error("Failed to emit metric:", e);
    }
  }

  return ok(data, options?.meta);
}

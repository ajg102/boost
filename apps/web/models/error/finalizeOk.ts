import { ProgramId, TenantId } from "@boost/types";
import { ok } from ".";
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
  return ok(data, options?.meta);
}

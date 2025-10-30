import { knex } from "@boost/db";
import { logger } from "@boost/logger";
import { SQSEvent } from "aws-lambda";

export const handler = async (event: SQSEvent) => {
  const db = knex();
  const rows: Array<{
    tenant_id: string;
    program_id?: string | null;
    user_id?: string | null;
    name: string;
    props: any;
    request_id?: string | null;
    correlation_id?: string | null;
    ts: string;
  }> = [];

  logger.debug({ recordsCount: event.Records.length, message: "Processing SQS event records" });
  for (const rec of event.Records) {
    try {
      const e = JSON.parse(rec.body);

      // Extract tenant_id from the event or use a default UUID
      const tenant_id = e.tenant_id || e.tenantId || "00000000-0000-0000-0000-000000000000";

      rows.push({
        tenant_id,
        program_id: e.program_id ?? e.programId ?? null,
        user_id: e.user_id ?? e.userId ?? null,
        name: e.name,
        props: e.props_json ?? e.props ?? {},
        request_id: e.request_id ?? e.requestId ?? null,
        correlation_id: e.correlation_id ?? e.correlationId ?? null,
        ts: e.ts ?? new Date().toISOString(),
      });
    } catch (error) {
      logger.error({ error, message: "Failed to parse SQS record" });
      // ignore bad messages
    }
  }

  if (!rows.length) return { ok: true, inserted: 0 };

  await db("metrics_event").insert(rows);
  return { ok: true, inserted: rows.length };
};

import { knex } from "@boost/db";
import { logger } from "@boost/logger";
import { SQSEvent } from "aws-lambda";

export const handler = async (event: SQSEvent) => {
  const db = knex();
  const rows: Array<[string | null, string | null, string, any, string]> = [];

  logger.debug({ recordsCount: event.Records.length, message: "Processing SQS event records" });
  for (const rec of event.Records) {
    try {
      const e = JSON.parse(rec.body);
      rows.push([
        e.session_id ?? null,
        e.user_id ?? null,
        e.name,
        e.props_json ?? e.props ?? {},
        e.ts ?? new Date().toISOString(),
      ]);
    } catch {
      // ignore bad messages
    }
  }

  if (!rows.length) return { ok: true, inserted: 0 };

  await db.insert(rows).into("metrics_event");
  return { ok: true, inserted: rows.length };
};

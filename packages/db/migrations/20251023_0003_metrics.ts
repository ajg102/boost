import type { Knex } from "knex";

/**
 * Creates the `metrics_event` table and its associated indexes used to store tenant-scoped event metrics.
 *
 * The table includes: `id` (UUID primary key, default generated), `tenant_id`, `program_id`, `user_id` (UUIDs, with `tenant_id` not nullable), `name` (event name), `props` (JSONB, defaults to `{}`), `request_id`, `correlation_id`, and `ts` (timestamp, defaults to now). Adds composite indexes on (`tenant_id`, `program_id`, `ts`) and (`tenant_id`, `name`, `ts`), plus a GIN index on `props` using `jsonb_path_ops`.
 */
export async function up(knex: Knex) {
  await knex.schema.createTable("metrics_event", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));

    t.uuid("tenant_id").notNullable().index();
    t.uuid("program_id").nullable().index();
    t.uuid("user_id").nullable().index();

    t.text("name").notNullable(); // 'session.start', 'pref.submit', etc.
    t.jsonb("props").notNullable().defaultTo(knex.raw(`'{}'::jsonb`));
    t.text("request_id");
    t.text("correlation_id");
    t.timestamp("ts").notNullable().defaultTo(knex.fn.now());

    t.index(["tenant_id", "program_id", "ts"], "idx_metrics_event_tenant_program_ts");
    t.index(["tenant_id", "name", "ts"], "idx_metrics_event_tenant_name_ts");
  });

  await knex.raw(`
    CREATE INDEX IF NOT EXISTS idx_metrics_event_props_gin
      ON metrics_event USING gin (props jsonb_path_ops);
    `);
}

/**
 * Drops the "metrics_event" table and its associated indexes from the database.
 */
export async function down(knex: Knex) {
  await knex.schema.dropTable("metrics_event");
}
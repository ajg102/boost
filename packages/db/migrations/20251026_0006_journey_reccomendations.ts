import { Knex } from "knex";

/**
 * Create the "journey_recommendation" table with its schema and indexes.
 *
 * Defines columns and constraints for recommendation storage including:
 * id (UUID primary, default `gen_random_uuid()`), `journey_session_id` (UUID, not null, FK → `journey_session.id` ON DELETE CASCADE),
 * `tenant_id` (UUID, not null, FK → `tenant.id` ON DELETE CASCADE), `program_id` (UUID, nullable, FK → `program.id` ON DELETE SET NULL),
 * `rank` (integer, default 0), `score` (decimal(5,2)), `title` (text), `summary` (text), `reasons_json` (jsonb, default `{}`), and `created_at` (timestamp, default now).
 * Also creates indexes `journey_recommendation_session_idx` on `journey_session_id` and `journey_recommendation_tenant_idx` on `tenant_id`.
 */
export async function up(knex: Knex) {
  await knex.schema.createTable("journey_recommendation", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.uuid("journey_session_id")
      .notNullable()
      .references("id")
      .inTable("journey_session")
      .onDelete("CASCADE");
    t.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    t.uuid("program_id").nullable().references("id").inTable("program").onDelete("SET NULL");
    t.integer("rank").notNullable().defaultTo(0);
    t.decimal("score", 5, 2).nullable();
    t.text("title").nullable();
    t.text("summary").nullable();
    t.jsonb("reasons_json").notNullable().defaultTo("{}");
    t.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    t.index(["journey_session_id"], "journey_recommendation_session_idx");
    t.index(["tenant_id"], "journey_recommendation_tenant_idx");
  });
}

/**
 * Drops the "journey_recommendation" table.
 */
export async function down(knex: Knex) {
  await knex.schema.dropTable("journey_recommendation");
}
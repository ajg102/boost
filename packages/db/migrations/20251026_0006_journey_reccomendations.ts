import { Knex } from "knex";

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

export async function down(knex: Knex) {
  await knex.schema.dropTable("journey_recommendation");
}

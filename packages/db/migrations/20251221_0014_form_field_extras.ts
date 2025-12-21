import type { Knex } from "knex";

export async function up(knex: Knex) {
  await knex.schema.alterTable("form_field", (table) => {
    table.boolean("enable_other").notNullable().defaultTo(false);
    table.float("step").nullable();
    table.float("min").nullable();
    table.float("max").nullable();
    table.string("accept").nullable();
    table.string("locale").notNullable().defaultTo("en-US");
  });
}

export async function down(knex: Knex) {
  await knex.schema.alterTable("form_field", (table) => {
    table.dropColumn("enable_other");
    table.dropColumn("step");
    table.dropColumn("min");
    table.dropColumn("max");
    table.dropColumn("accept");
    table.dropColumn("locale");
  });
}

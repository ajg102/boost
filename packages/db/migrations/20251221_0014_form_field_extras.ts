import type { Knex } from "knex";

/**
 * Adds new columns to the "form_field" table to support additional input metadata.
 *
 * Adds: `enable_other` (boolean, default false), `step` (float, nullable), `min` (float, nullable),
 * `max` (float, nullable), `accept` (string, nullable), and `locale` (string, default "en-US").
 */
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

/**
 * Reverts the schema changes on the `form_field` table by dropping the added columns.
 *
 * Removes the `enable_other`, `step`, `min`, `max`, `accept`, and `locale` columns from `form_field`.
 */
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
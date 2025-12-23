import type { Knex } from "knex";

export async function up(knex: Knex) {
  await knex.schema.alterTable("form", (table) => {
    table.text("completion_message_markdown").nullable();
  });
}

export async function down(knex: Knex) {
  await knex.schema.alterTable("form", (table) => {
    table.dropColumn("completion_message_markdown");
  });
}

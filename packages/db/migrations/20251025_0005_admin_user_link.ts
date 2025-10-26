import type { Knex } from "knex";

export async function up(knex: Knex) {
  await knex.schema.alterTable("admin_user", (t) => {
    t.uuid("user_id").references("id").inTable("user").onDelete("cascade");
  });

  const hasEmail = await knex.schema.hasColumn("admin_user", "email");
  if (hasEmail) {
    await knex.schema.alterTable("admin_user", (t) => {
      t.dropColumn("email");
    });
  }
}

export async function down(knex: Knex) {
  await knex.schema.alterTable("admin_user", (t) => {
    t.dropColumn("user_id");
  });
}

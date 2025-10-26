import type { Knex } from "knex";

/**
 * Modify the "admin_user" table to reference the "user" table and remove the legacy email column if present.
 *
 * Adds a `user_id` UUID column that references `user.id` with `ON DELETE CASCADE`. If an `email` column exists on
 * `admin_user`, it is dropped.
 *
 * @param knex - Knex instance used to apply the schema changes
 */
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

/**
 * Reverts the migration by removing the `user_id` column from the `admin_user` table.
 */
export async function down(knex: Knex) {
  await knex.schema.alterTable("admin_user", (t) => {
    t.dropColumn("user_id");
  });
}
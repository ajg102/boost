import type { Knex } from "knex";

/**
 * Make the (form_id, position) uniqueness constraint on form_field DEFERRABLE so
 * we can safely swap/reorder positions within a transaction (e.g. upserts that
 * update multiple rows' positions) by deferring the constraint check to commit.
 */
export async function up(knex: Knex): Promise<void> {
  // Knex's schema builder can't express DEFERRABLE constraints, so we use raw SQL.
  await knex.raw(`
    ALTER TABLE form_field
      DROP CONSTRAINT IF EXISTS form_field_form_position_unique;
  `);

  await knex.raw(`
    ALTER TABLE form_field
      ADD CONSTRAINT form_field_form_position_unique
      UNIQUE (form_id, position)
      DEFERRABLE INITIALLY IMMEDIATE;
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`
    ALTER TABLE form_field
      DROP CONSTRAINT IF EXISTS form_field_form_position_unique;
  `);

  // Recreate as a normal (non-deferrable) unique constraint.
  await knex.raw(`
    ALTER TABLE form_field
      ADD CONSTRAINT form_field_form_position_unique
      UNIQUE (form_id, position);
  `);
}

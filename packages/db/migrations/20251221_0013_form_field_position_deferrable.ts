import type { Knex } from "knex";

/**
 * Make the UNIQUE constraint on (form_id, position) in the form_field table DEFERRABLE.
 *
 * This defers constraint checks until commit, allowing safe reordering or bulk updates
 * of field positions within a transaction (for example, multi-row upserts that adjust positions).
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

/**
 * Reverts the deferrable unique constraint on the form_field table to a standard non-deferrable unique constraint.
 *
 * Drops the constraint named `form_field_form_position_unique` if it exists and recreates it as `UNIQUE(form_id, position)` without `DEFERRABLE`.
 */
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
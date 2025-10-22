import type { Knex } from "knex";

export async function up(knex: Knex) {
  await knex.raw(`CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;`);
  await knex.raw(`CREATE EXTENSION IF NOT EXISTS citext WITH SCHEMA public;`);

  // Request-scoped context GUCs
  // tenant
  await knex.raw(`
    DO $$
    BEGIN
      PERFORM current_setting('app.current_tenant_id');
    EXCEPTION WHEN undefined_object THEN
      PERFORM set_config('app.current_tenant_id','', true);
    END$$;
  `);
  // user
  await knex.raw(`
    DO $$
    BEGIN
      PERFORM current_setting('app.current_user_id');
    EXCEPTION WHEN undefined_object THEN
      PERFORM set_config('app.current_user_id','', true);
    END$$;
  `);

  await knex.raw(`
    CREATE OR REPLACE FUNCTION current_tenant_id() RETURNS uuid AS $$
      SELECT NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    $$ LANGUAGE sql STABLE;
  `);
}

export async function down(knex: Knex) {
  await knex.raw(`DROP SCHEMA IF EXISTS dev CASCADE;`);
  await knex.raw(`DROP SCHEMA IF EXISTS stg CASCADE;`);
  await knex.raw(`DROP SCHEMA IF EXISTS prod CASCADE;`);
  await knex.raw(`DROP FUNCTION IF EXISTS current_tenant_id();`);
}

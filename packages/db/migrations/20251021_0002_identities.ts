import type { Knex } from "knex";

/**
 * Create database schema for authentication, tenancy, and programs.
 *
 * Creates tables and supporting objects used by identity and tenant features, including admin_user, user (with anonymous/email constraint), account, session, verification_token, tenant (with enums and ai_prefs JSON), tenant_brand, program, and program_version (with generated `is_current` column and current-version uniqueness constraints). Also creates necessary indexes, enum types in the public schema, and the `program_current` view.
 */
export async function up(knex: Knex) {
  await knex.schema.createTable("admin_user", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.text("email").notNullable().unique();
    t.text("password_hash").notNullable();
    t.text("role").notNullable().defaultTo("admin");
    t.timestamp("created_at").defaultTo(knex.fn.now());
  });

  // Auth.js Users table with additional fields
  await knex.schema.createTable("user", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.text("name");
    t.specificType("email", "citext").unique();
    t.timestamp("email_verified");
    t.text("image");
    t.text("first_name");
    t.text("last_name");
    t.boolean("is_anonymous").notNullable().defaultTo(true);
    t.timestamp("last_login_at");
    t.timestamp("created_at").defaultTo(knex.fn.now());
    t.timestamp("updated_at").defaultTo(knex.fn.now());
  });

  await knex.raw(
    `create index if not exists user_last_login_at_idx on "user"(last_login_at desc);`
  );

  // Auth.js Accounts table for OAuth providers
  await knex.schema.createTable("account", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.uuid("user_id").notNullable().references("id").inTable("user").onDelete("cascade");
    t.text("type").notNullable();
    t.text("provider").notNullable();
    t.text("provider_account_id").notNullable();
    t.text("refresh_token");
    t.text("access_token");
    t.integer("expires_at");
    t.text("token_type");
    t.text("scope");
    t.text("id_token");
    t.text("session_state");
    t.timestamp("created_at").defaultTo(knex.fn.now());
    t.timestamp("updated_at").defaultTo(knex.fn.now());

    t.unique(["provider", "provider_account_id"]);
  });

  // Auth.js Sessions table with anonymous support and additional fields
  await knex.schema.createTable("session", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.uuid("user_id").references("id").inTable("user").onDelete("cascade");
    t.text("session_token").notNullable().unique();
    t.timestamp("expires").notNullable();
    t.text("ip_address");
    t.text("user_agent");
    t.jsonb("attrs_json").notNullable().defaultTo("{}");
    t.timestamp("created_at").defaultTo(knex.fn.now());
    t.timestamp("last_seen_at").notNullable().defaultTo(knex.fn.now());
  });

  // Add constraint to ensure email is not null when anonymous is false
  await knex.raw(`
    ALTER TABLE "user"
    ADD CONSTRAINT email_required_when_not_anonymous
    CHECK (
      (is_anonymous = true  AND email IS NULL) OR
      (is_anonymous = false AND email IS NOT NULL)
    )
  `);

  // Auth.js Verification tokens for magic links
  await knex.schema.createTable("verification_token", (t) => {
    t.text("identifier").notNullable();
    t.text("token").notNullable();
    t.timestamp("expires").notNullable();
    t.timestamp("created_at").defaultTo(knex.fn.now());

    t.primary(["identifier", "token"]);
  });

  await knex.raw(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
                     WHERE n.nspname = 'public' AND t.typname = 'tenant_plan') THEN
        CREATE TYPE public.tenant_plan AS ENUM ('free', 'pilot', 'paid', 'enterprise');
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
                     WHERE n.nspname = 'public' AND t.typname = 'tenant_state') THEN
        CREATE TYPE public.tenant_state AS ENUM ('active', 'suspended');
      END IF;
    END $$;
    `);

  await knex.schema.createTable("tenant", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.specificType("slug", "citext").notNullable().unique();
    t.text("display_name").notNullable();
    t.enu("plan", null, {
      useNative: true,
      enumName: "tenant_plan",
      existingType: true,
      schemaName: "public",
    })
      .notNullable()
      .defaultTo("pilot");
    t.enu("state", null, {
      useNative: true,
      enumName: "tenant_state",
      existingType: true,
      schemaName: "public",
    })
      .notNullable()
      .defaultTo("active");
    t.string("country_code", 3).notNullable().defaultTo("US");
    t.string("region_code", 10).notNullable().defaultTo("MI");
    t.text("city").notNullable().defaultTo("Not specified");
    t.text("zip_code").notNullable().defaultTo("11111");
    t.index(["region_code"], "idx_region_code");
    t.specificType("tenant_email", "citext[]").defaultTo(
      knex.raw("ARRAY['blake@getboost.tech']::citext[]")
    );
    t.jsonb("ai_prefs_json")
      .notNullable()
      .defaultTo(
        knex.raw(`'{
      "model_policy": { "deterministic": true, "temperature": 0.15 },
      "recommendations": { "min": 3, "max": 5 },
      "todos": { "default_due_days": 14 },
      "checkpoints": { "default_target_days": 30 },
      "guardrails": { "forbidden_program_slugs": [] },
      "pii": { "strip_emails": true, "strip_phones": true, "strip_urls": true },
      "sse": { "enabled": true }
    }'::jsonb`)
      );

    t.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    t.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
  });

  await knex.raw(
    `CREATE INDEX IF NOT EXISTS tenant_ai_prefs_gin ON tenant USING gin (ai_prefs_json)`
  );

  await knex.schema.createTable("tenant_brand", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    t.jsonb("theme_json").notNullable().defaultTo("{}");
    t.text("logo_url").nullable();
    t.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    t.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    t.unique(["tenant_id"], { indexName: "tenant_brand_tenant_unique" });
  });

  // program anchor table
  await knex.schema.createTable("program", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");

    t.timestamp("created_at").notNullable().defaultTo(knex.fn.now());

    t.index(["tenant_id"], "program_tenant_idx");
  });

  await knex.schema.createTable("program_version", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.uuid("program_id").notNullable().references("id").inTable("program").onDelete("CASCADE");
    t.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    t.text("name").notNullable();
    t.text("summary").nullable();
    t.specificType("slug", "citext").notNullable();
    t.text("cost").notNullable().defaultTo("Not stated");
    t.specificType("tags", "text[]").notNullable().defaultTo(knex.raw("ARRAY[]::text[]"));
    t.text("duration").notNullable().defaultTo("Not stated");
    t.text("location").notNullable().defaultTo("Not stated");
    t.specificType("deadlines", "text[]").notNullable().defaultTo(knex.raw("ARRAY[]::text[]"));
    t.text("eligibility").notNullable().defaultTo("Not stated");
    t.text("program_url").nullable();
    t.text("application_url").nullable();
    t.timestamp("valid_from").notNullable().defaultTo(knex.fn.now());
    t.timestamp("valid_to").nullable(); // null => current
    t.integer("version").notNullable().defaultTo(1); // increment on each new row per program_id

    t.index(["program_id", "valid_from"]);
    t.index(["tenant_id", "valid_from"]);
  });

  await knex.raw(`
    ALTER TABLE program_version
    ADD COLUMN is_current boolean GENERATED ALWAYS AS (valid_to IS NULL) STORED;

    -- Exactly one current row per program
    CREATE UNIQUE INDEX program_version_current_uniq
      ON program_version (program_id)
      WHERE valid_to IS NULL;

    -- Optional: enforce that "slug" is unique per tenant among current rows
    CREATE UNIQUE INDEX program_version_tenant_slug_current_uniq
      ON program_version (tenant_id, slug)
      WHERE valid_to IS NULL AND slug IS NOT NULL;
  `);

  await knex.schema.createViewOrReplace("program_current", (view) => {
    view.as(
      knex
        .select([
          "id",
          "program_id",
          "tenant_id",
          "name",
          "summary",
          "slug",
          "cost",
          "tags",
          "duration",
          "location",
          "deadlines",
          "eligibility",
          "program_url",
          "application_url",
        ])
        .from("program_version")
        .where("is_current", true)
        .andWhere("valid_to", null)
    );
  });
}

/**
 * Reverts the migration by dropping the `program_current` view and all related tables created in the corresponding `up` migration.
 *
 * @param knex - The Knex instance used to execute schema changes
 */
export async function down(knex: Knex) {
  await knex.schema.dropView("program_current");
  await knex.schema.dropTable("program_version");
  await knex.schema.dropTable("program");
  await knex.schema.dropTable("tenant_brand");
  await knex.schema.dropTable("tenant");
  await knex.schema.dropTable("verification_token");
  await knex.schema.dropTable("session");
  await knex.schema.dropTable("account");
  await knex.schema.dropTable("user");
  await knex.schema.dropTable("admin_user");
}
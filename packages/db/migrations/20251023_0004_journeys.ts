import type { Knex } from "knex";

const FORM_FIELD_TYPES = [
  "text",
  "email",
  "textarea",
  "select",
  "checkbox",
  "radio",
  "richtext",
  "integer",
  "decimal",
  "currency",
  "boolean",
  "date",
  "time",
  "datetime",
  "phone",
  "url",
  "color",
  "rating",
  "slider",
  "file_upload",
  "image_upload",
  "signature",
  "multiselect",
  "tags",
  "record_reference",
  "user_reference",
  "geopoint",
  "address",
  "computed",
  "hidden",
  "consent",
  "terms",
  "repeater",
  "table",
  "matrix",
  "heading",
  "description",
  "divider",
  "html",
  "page_break",
  "captcha",
];

/**
 * Create enums, tables, indexes, and views to support forms and journey tracking.
 *
 * Sets up PostgreSQL enum types and creates the following schema objects (idempotently where applicable):
 * - Enums: form_state, journey_status, todo_status, milestone_state, form_field_type
 * - Tables: form, form_field, journey_session, journey_todo, journey_milestone, form_answer
 * - Alters program_version to add agent_config_json and related indexes
 * - Indexes and unique constraints to enforce tenant/slug/version uniqueness, single published form per slug, active-session uniqueness, and query performance
 * - Views: journey_answer_v (derives textual answer and exposes answer JSON) and journey_session_snapshot_v (augments sessions with last answer time and answer counts)
 */
export async function up(knex: Knex) {
  // enums
  await knex.raw(`
        DO $$
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
                         WHERE n.nspname = 'public' AND t.typname = 'form_state') THEN
            CREATE TYPE public.form_state AS ENUM ('draft', 'published', 'archived');
          END IF;
          IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
                         WHERE n.nspname = 'public' AND t.typname = 'journey_status') THEN
            CREATE TYPE public.journey_status AS ENUM ('active', 'completed', 'abandoned');
          END IF;
          IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
                         WHERE n.nspname = 'public' AND t.typname = 'todo_status') THEN
            CREATE TYPE public.todo_status AS ENUM ('pending', 'in_progress', 'done');
          END IF;
          IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
                         WHERE n.nspname = 'public' AND t.typname = 'milestone_state') THEN
            CREATE TYPE public.milestone_state AS ENUM ('proposed', 'approved', 'rejected', 'completed');
          END IF;
          IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
                         WHERE n.nspname = 'public' AND t.typname = 'form_field_type') THEN
            CREATE TYPE public.form_field_type AS ENUM (${FORM_FIELD_TYPES.map(
              (type) => `'${type}'`
            ).join(",")});
          END IF;
        END $$;
        `);
  // Forms
  await knex.schema.createTable("form", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    t.specificType("slug", "citext").notNullable();
    t.text("title").notNullable();
    t.text("description").nullable();
    t.integer("version").notNullable().defaultTo(1);
    t.enu("state", null, {
      useNative: true,
      enumName: "form_state",
      existingType: true,
      schemaName: "public",
    })
      .notNullable()
      .defaultTo("draft");
    t.jsonb("schema_json").notNullable().defaultTo(knex.raw(`'{}'::jsonb`));
    t.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    t.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());

    t.unique(["tenant_id", "slug", "version"], { indexName: "form_tenant_slug_version_unique" });
  });

  await knex.schema.raw(`CREATE UNIQUE INDEX IF NOT EXISTS form_pkey ON "form"(id uuid_ops)`);
  await knex.schema.raw(
    `CREATE UNIQUE INDEX IF NOT EXISTS form_tenant_slug_version_unique ON "form"(tenant_id uuid_ops, slug citext_ops, version int4_ops)`
  );
  await knex.schema.raw(`CREATE INDEX IF NOT EXISTS form_tenant_idx ON "form"(tenant_id uuid_ops)`);
  await knex.schema.raw(`CREATE UNIQUE INDEX IF NOT EXISTS form_one_published_per_slug 
        ON "form"(tenant_id uuid_ops, slug citext_ops) 
        WHERE state = 'published'::form_state
    `);

  await knex.schema.createTable("form_field", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.specificType("question_key", "citext").notNullable();
    t.uuid("form_id").notNullable().references("id").inTable("form").onDelete("CASCADE");
    t.integer("position").notNullable().defaultTo(0);
    t.enu("type", null, {
      useNative: true,
      enumName: "form_field_type",
      existingType: true,
      schemaName: "public",
    }).notNullable();
    t.text("label").notNullable();
    t.text("placeholder").nullable();
    t.boolean("required").notNullable().defaultTo(false);
    t.specificType("options", "text[]");
    t.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    t.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    t.unique(["form_id", "position"], { indexName: "form_field_form_position_unique" });
  });

  await knex.schema.raw(
    `CREATE UNIQUE INDEX IF NOT EXISTS form_field_pkey ON form_field(id uuid_ops)`
  );
  await knex.schema.raw(
    `CREATE UNIQUE INDEX IF NOT EXISTS form_field_form_position_unique ON form_field(form_id uuid_ops,position int4_ops)`
  );
  await knex.schema.raw(
    `CREATE INDEX IF NOT EXISTS form_field_form_idx ON form_field(form_id uuid_ops)`
  );
  await knex.schema.raw(
    `CREATE UNIQUE INDEX IF NOT EXISTS form_field_question_key_unique ON form_field(form_id uuid_ops,question_key citext_ops)`
  );

  // Journeys
  await knex.schema.createTable("journey_session", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    t.uuid("user_id").notNullable().references("id").inTable("user").onDelete("CASCADE");
    t.uuid("entry_form_id").notNullable().references("id").inTable("form").onDelete("CASCADE");
    t.enu("status", null, {
      useNative: true,
      enumName: "journey_status",
      existingType: true,
      schemaName: "public",
    })
      .notNullable()
      .defaultTo("active");
    t.jsonb("attrs_json").notNullable().defaultTo("{}");
    t.timestamp("started_at").notNullable().defaultTo(knex.fn.now());
    t.timestamp("completed_at").nullable();
    t.index(["tenant_id"], "journey_session_tenant_idx");
  });

  await knex.raw(`
        CREATE UNIQUE INDEX IF NOT EXISTS journey_session_unique_active
          ON journey_session(user_id, entry_form_id)
          WHERE status = 'active'
      `);

  await knex.raw(`
        CREATE INDEX IF NOT EXISTS journey_session_user_status_idx
          ON journey_session(user_id, status)
      `);

  await knex.schema.alterTable("program_version", (t) => {
    t.jsonb("agent_config_json")
      .notNullable()
      .defaultTo(
        knex.raw(`'{
          "available_to_agent": true,
          "eligibility": { "tags_any_of": [], "exclude_if": [] },
          "weight": 1.0
        }'::jsonb`)
      );
    t.index(["tenant_id"], "program_agent_tenant_idx");
  });

  await knex.raw(
    `CREATE INDEX IF NOT EXISTS program_agent_cfg_gin ON program_version USING gin (agent_config_json)`
  );

  await knex.schema.createTable("journey_todo", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.uuid("journey_session_id")
      .notNullable()
      .references("id")
      .inTable("journey_session")
      .onDelete("CASCADE");
    t.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    t.integer("rank").notNullable().defaultTo(0);
    t.text("title").notNullable();
    t.text("description").nullable();
    t.enu("status", null, {
      useNative: true,
      enumName: "todo_status",
      existingType: true,
      schemaName: "public",
    })
      .notNullable()
      .defaultTo("pending");
    t.timestamp("due_at").nullable();
    t.jsonb("meta_json").notNullable().defaultTo("{}");
    t.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    t.index(["journey_session_id"], "journey_todo_session_idx");
    t.index(["tenant_id"], "journey_todo_tenant_idx");
  });

  await knex.schema.createTable("journey_milestone", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.uuid("journey_session_id")
      .notNullable()
      .references("id")
      .inTable("journey_session")
      .onDelete("CASCADE");
    t.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    t.text("title").notNullable();
    t.text("summary").nullable();
    t.enu("state", null, {
      useNative: true,
      enumName: "milestone_state",
      existingType: true,
      schemaName: "public",
    })
      .notNullable()
      .defaultTo("proposed");
    t.timestamp("target_at").nullable();
    t.jsonb("payload_json").notNullable().defaultTo("{}");
    t.timestamp("created_at").defaultTo(knex.fn.now());
    t.index(["journey_session_id", "created_at"], "journey_milestone_session_time_idx");
  });

  await knex.schema.createTable("form_answer", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    t.uuid("form_id").notNullable().references("id").inTable("form").onDelete("CASCADE");
    t.uuid("field_id").notNullable().references("id").inTable("form_field").onDelete("CASCADE");
    t.specificType("question_key", "citext").notNullable();
    t.enu("field_type", FORM_FIELD_TYPES, {
      useNative: true,
      enumName: "form_field_type",
      existingType: true,
      schemaName: "public",
    }).notNullable();
    t.text("field_label_snapshot").notNullable();
    t.text("option_key");
    t.text("option_label_snapshot");
    t.jsonb("value_json").notNullable().defaultTo(knex.raw(`'{}'::jsonb`));
    t.uuid("journey_session_id")
      .nullable()
      .references("id")
      .inTable("journey_session")
      .onDelete("CASCADE");
    t.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.raw(
    `CREATE UNIQUE INDEX IF NOT EXISTS form_answer_pkey ON form_answer(id uuid_ops)`
  );

  await knex.schema.raw(
    `CREATE INDEX IF NOT EXISTS form_answer_by_form ON form_answer(tenant_id uuid_ops,form_id uuid_ops)`
  );
  await knex.schema.raw(
    `CREATE INDEX IF NOT EXISTS form_answer_time_idx ON form_answer(created_at timestamptz_ops)`
  );
  await knex.schema.raw(
    `CREATE INDEX IF NOT EXISTS form_answer_session_idx ON form_answer(journey_session_id uuid_ops)`
  );
  await knex.schema.raw(
    `CREATE INDEX IF NOT EXISTS form_answer_tenant_session_time_idx ON form_answer(tenant_id uuid_ops,journey_session_id uuid_ops,created_at timestamptz_ops)`
  );
  await knex.schema.raw(
    `CREATE UNIQUE INDEX IF NOT EXISTS form_answer_session_question_unique ON form_answer(journey_session_id uuid_ops,question_key citext_ops) WHERE journey_session_id IS NOT NULL`
  );
  await knex.schema.raw(
    `CREATE INDEX IF NOT EXISTS idx_form_answer_tenant_session ON form_answer(tenant_id uuid_ops,journey_session_id uuid_ops)`
  );
  await knex.schema.raw(
    `CREATE INDEX IF NOT EXISTS idx_form_answer_tenant_form ON form_answer(tenant_id uuid_ops,form_id uuid_ops)`
  );
  await knex.schema.raw(
    `CREATE INDEX IF NOT EXISTS form_answer_tenant_created_idx ON form_answer(tenant_id uuid_ops, created_at timestamptz_ops)`
  );

  await knex.raw(`CREATE OR REPLACE VIEW journey_answer_v AS 
SELECT 
    id,
    journey_session_id AS session_id,
    tenant_id,
    form_id,
    field_id,
    question_key::text AS question_key,
    CASE 
        WHEN jsonb_exists(value_json, 'value') THEN value_json->>'value'
        WHEN jsonb_exists(value_json, 'text') THEN value_json->>'text'
        WHEN jsonb_exists(value_json, 'selected') THEN value_json->>'selected'
        WHEN jsonb_typeof(value_json) = 'string' THEN value_json #>> '{}'
        ELSE NULL
    END::text AS value_text,
    value_json AS answer_json,
    created_at
FROM form_answer
WHERE journey_session_id IS NOT NULL;
`);
  await knex.raw(`
    CREATE OR REPLACE VIEW journey_session_snapshot_v AS
    SELECT
      js.*,
      (SELECT MAX(created_at) FROM form_answer fa WHERE fa.journey_session_id = js.id) AS last_answer_at,
      (SELECT COUNT(*) FROM form_answer fa WHERE fa.journey_session_id = js.id) AS answers_count
    FROM journey_session js
  `);
}

/**
 * Reverts the migration by removing created views, tables, and the `agent_config_json` column.
 *
 * Drops the views `journey_answer_v` and `journey_session_snapshot_v`, then drops the tables
 * `form_answer`, `journey_milestone`, `journey_todo`, `journey_session`, `form_field`, and `form`,
 * and finally removes the `agent_config_json` column from `program_version`.
 */
export async function down(knex: Knex) {
  await knex.schema.dropView("journey_answer_v");
  await knex.schema.dropView("journey_session_snapshot_v");
  await knex.schema.dropTable("form_answer");
  await knex.schema.dropTable("journey_milestone");
  await knex.schema.dropTable("journey_todo");
  await knex.schema.dropTable("journey_session");
  await knex.schema.dropTable("form_field");
  await knex.schema.dropTable("form");
  await knex.schema.alterTable("program_version", (t) => {
    t.dropColumn("agent_config_json");
  });
}

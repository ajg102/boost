import type { Knex } from "knex";
import {
  createJsonbDeepMergeAggregate,
  createJsonbDeepMergeFunction,
  createJsonbFromDottedFunction,
  dropJsonbHelperFunctions,
} from "../src/helpers/sql-functions";

const DEFAULT_FORM_SUBMISSION_STATUSES = [
  {
    status: "pending",
    label: "Pending",
    description: "The form submission is pending.",
    sort_order: 100,
    is_active: true,
    is_terminal: false,
    base_color: "gray",
  },
  {
    status: "in_review",
    label: "In Review",
    description: "The form submission is in review.",
    sort_order: 200,
    is_active: true,
    is_terminal: false,
    base_color: "yellow",
  },
  {
    status: "approved",
    label: "Approved",
    description: "The form submission is approved.",
    sort_order: 300,
    is_active: true,
    is_terminal: true,
    base_color: "green",
  },
  {
    status: "rejected",
    label: "Rejected",
    description: "The form submission is rejected.",
    sort_order: 400,
    is_active: true,
    is_terminal: true,
    base_color: "red",
  },
];

export async function up(knex: Knex) {
  // Create JSONB helper functions
  await knex.raw(createJsonbFromDottedFunction());
  await knex.raw(createJsonbDeepMergeFunction());
  await knex.raw(createJsonbDeepMergeAggregate());

  const [SYSTEM_USER] = await knex("user")
    .insert({
      name: "System Administrator",
      email: "sysadmin@getboost.tech",
      is_anonymous: false,
      created_at: knex.fn.now(),
      updated_at: knex.fn.now(),
    })
    .returning("id");
  await knex.schema.createTable("form_submission", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    table.uuid("form_id").notNullable().references("id").inTable("form").onDelete("CASCADE");
    table.uuid("user_id").notNullable().references("id").inTable("user").onDelete("CASCADE");
    table.jsonb("metadata").notNullable().defaultTo(knex.raw(`'{}'::jsonb`));
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("form_submission_status", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table
      .uuid("form_submission_id")
      .notNullable()
      .references("id")
      .inTable("form_submission")
      .onDelete("CASCADE");
    table.specificType("status", "citext").notNullable();
    table
      .uuid("performed_by_user_id")
      .notNullable()
      .references("id")
      .inTable("user")
      .onDelete("CASCADE");
    table.timestamp("performed_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("valid_from").notNullable().defaultTo(knex.fn.now());
    table.timestamp("valid_to").nullable();
  });

  // Add generated column for is_current (similar to program_version)
  await knex.raw(`
        ALTER TABLE form_submission_status
        ADD COLUMN is_current boolean GENERATED ALWAYS AS (valid_to IS NULL) STORED;
    
        -- Exactly one current row per form submission
        CREATE UNIQUE INDEX form_submission_status_current_uniq
            ON form_submission_status (form_submission_id)
          WHERE valid_to IS NULL;
      `);

  await knex.schema.createViewOrReplace("form_submission_status_current", (view) => {
    view.as(
      knex
        .select([
          "form_submission.id as form_submission_id",
          "form_submission.tenant_id",
          "form_submission.form_id",
          "form_submission.user_id",
          "form_submission.metadata",
          "form_submission.created_at",
          "form_submission_status.status",
          "form_submission_status.performed_by_user_id",
          "form_submission_status.performed_at as form_submission_status_performed_at",
          "form_submission_status.valid_from as form_submission_status_valid_from",
          "form_submission_status.valid_to as form_submission_status_valid_to",
        ])
        .from("form_submission_status")
        .join(
          "form_submission",
          "form_submission_status.form_submission_id",
          "=",
          "form_submission.id"
        )
        .where("is_current", true)
    );
  });

  await knex.schema.createTable("tenant_form_submission_status", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    table.specificType("status", "citext").notNullable();
    table.text("label").notNullable();
    table.text("description").nullable();
    table.integer("sort_order").notNullable().defaultTo(100);
    table.text("base_color").notNullable().defaultTo("gray");
    table.boolean("is_active").notNullable().defaultTo(true);
    table.boolean("is_terminal").notNullable().defaultTo(false);
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("archived_at").nullable();
    table.unique(["tenant_id", "status"]);
  });

  await knex.schema.createTable("tenant_settings", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    table.specificType("key", "citext").notNullable(); // e.g. "form_submission.status.default"
    table.jsonb("value").nullable(); // allows for arbitrary JSON data
    table.unique(["tenant_id", "key"]);
  });

  // Create view for tenant settings aggregated as nested JSONB
  await knex.raw(`
    CREATE OR REPLACE VIEW tenant_settings_aggregated AS
    SELECT
      t.id AS tenant_id,
      coalesce(
        public.jsonb_deep_merge_agg(public.jsonb_from_dotted(s.key, s.value)),
        '{}'::jsonb
      ) AS settings
    FROM tenant t
    LEFT JOIN tenant_settings s
      ON s.tenant_id = t.id
    GROUP BY t.id;
  `);

  const allTenantIds = await knex("tenant").select("id");

  // Collect all tenant_form_submission_status rows for batch insert
  const tenantFormSubmissionStatusRows = allTenantIds.flatMap((tenantId) =>
    DEFAULT_FORM_SUBMISSION_STATUSES.map((status) => ({
      tenant_id: tenantId.id,
      ...status,
    }))
  );

  // Batch insert tenant_form_submission_status rows
  if (tenantFormSubmissionStatusRows.length > 0) {
    await knex("tenant_form_submission_status").insert(tenantFormSubmissionStatusRows);
  }

  // Collect all tenant_settings rows for batch insert
  const tenantSettingsRows = allTenantIds.map((tenantId) => ({
    tenant_id: tenantId.id,
    key: "submission.default_status",
    value: { value: "pending" },
  }));

  // Batch insert tenant_settings rows
  if (tenantSettingsRows.length > 0) {
    await knex("tenant_settings").insert(tenantSettingsRows);
  }

  const submittedJourneys = await knex("journey_session")
    .select(
      "journey_session.id as id",
      "journey_session.entry_form_id as form_id",
      "journey_session.user_id as user_id",
      "journey_session.completed_at as created_at",
      "form.tenant_id as tenant_id"
    )
    .where("status", "completed")
    .join("form", "form.id", "=", "journey_session.entry_form_id")
    .join("tenant", "tenant.id", "=", "form.tenant_id");

  // Collect all form_submission rows for batch insert
  const formSubmissionRows = submittedJourneys.map((journey) => ({
    tenant_id: journey.tenant_id,
    form_id: journey.form_id,
    user_id: journey.user_id,
    created_at: journey.created_at,
    metadata: {
      journey_session_id: journey.id,
    },
  }));

  // Batch insert form_submissions and get inserted rows with IDs
  let insertedFormSubmissions: Array<{
    id: string;
    tenant_id: string;
    form_id: string;
    user_id: string;
    created_at: Date;
    metadata: {
      journey_session_id: string;
    };
  }> = [];

  if (formSubmissionRows.length > 0) {
    insertedFormSubmissions = await knex("form_submission")
      .insert(formSubmissionRows)
      .returning(["id", "tenant_id", "form_id", "user_id", "created_at", "metadata"]);
  }

  // Collect all form_submission_status rows for batch insert
  const formSubmissionStatusRows = insertedFormSubmissions.map((formSubmission) => ({
    form_submission_id: formSubmission.id,
    status: "pending",
    performed_by_user_id: SYSTEM_USER.id,
    performed_at: formSubmission.created_at,
    valid_from: formSubmission.created_at,
    valid_to: null,
  }));

  // Batch insert form_submission_status rows
  if (formSubmissionStatusRows.length > 0) {
    await knex("form_submission_status").insert(formSubmissionStatusRows);
  }
}

export async function down(knex: Knex) {
  await knex.schema.dropViewIfExists("tenant_settings_aggregated");
  await knex.schema.dropViewIfExists("form_submission_status_current");
  await knex.schema.dropTableIfExists("form_submission_status");
  await knex.schema.dropTableIfExists("form_submission");
  await knex.schema.dropTableIfExists("tenant_form_submission_status");
  await knex.schema.dropTableIfExists("tenant_settings");
  await knex("user").where("email", "sysadmin@getboost.tech").del();

  // Drop JSONB helper functions
  await knex.raw(dropJsonbHelperFunctions());
}

import type { Knex } from "knex";

/**
 * Creates an SCD2-compliant tenant_payment table for tracking payment information and plan status over time.
 * Also creates a view to fetch current tenant plans and drops the existing state and plan columns from tenant table.
 */
export async function up(knex: Knex) {
  // Create payment status enum if it doesn't exist
  await knex.raw(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
                     WHERE n.nspname = 'public' AND t.typname = 'payment_status') THEN
        CREATE TYPE public.payment_status AS ENUM ('active', 'past_due', 'canceled', 'trialing', 'unpaid', 'incomplete');
      END IF;
    END $$;
  `);

  // Create tenant_payment table with SCD2 structure
  await knex.schema.createTable("tenant_payment", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");

    // Plan and state information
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

    // Payment information
    t.text("subscription_id").nullable(); // External payment provider subscription ID
    t.text("payment_provider").nullable(); // e.g., 'stripe', 'stripe-checkout', etc.
    t.specificType("billing_email", "citext").nullable();
    t.enu("payment_status", null, {
      useNative: true,
      enumName: "payment_status",
      existingType: true,
      schemaName: "public",
    }).nullable();
    t.timestamp("current_period_start").nullable();
    t.timestamp("current_period_end").nullable();
    t.timestamp("canceled_at").nullable();
    t.timestamp("trial_end").nullable();
    t.jsonb("payment_metadata").nullable().defaultTo("{}"); // For additional payment provider-specific data

    // SCD2 fields
    t.timestamp("valid_from").notNullable().defaultTo(knex.fn.now());
    t.timestamp("valid_to").nullable(); // NULL means current version

    // Audit fields
    t.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    t.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());

    // Indexes
    t.index(["tenant_id", "valid_from"]);
    t.index(["tenant_id", "valid_to"]);
    t.index(["subscription_id"]);
    t.index(["payment_provider"]);
  });

  // Add generated column for is_current (similar to program_version)
  await knex.raw(`
    ALTER TABLE tenant_payment
    ADD COLUMN is_current boolean GENERATED ALWAYS AS (valid_to IS NULL) STORED;

    -- Exactly one current row per tenant
    CREATE UNIQUE INDEX tenant_payment_current_uniq
        ON tenant_payment (tenant_id)
      WHERE valid_to IS NULL;
  `);

  // Migrate existing data from tenant table to tenant_payment
  await knex.raw(`
    INSERT INTO tenant_payment (tenant_id, plan, state, valid_from, valid_to, created_at, updated_at)
    SELECT 
      id as tenant_id,
      plan,
      state,
      created_at as valid_from,
      NULL as valid_to,
      created_at,
      updated_at
    FROM tenant;
  `);

  // Create view for tenants with current plan data (tenant-first)
  await knex.schema.createViewOrReplace("tenant_payment_current", (view) => {
    view.as(
      knex
        .select([
          // Tenant fields first
          "tenant.id",
          "tenant.slug",
          "tenant.display_name",
          "tenant.country_code",
          "tenant.region_code",
          "tenant.city",
          "tenant.zip_code",
          "tenant.tenant_email",
          "tenant.ai_prefs_json",
          "tenant.created_at",
          "tenant.updated_at",
          // Current plan data (supplementary)
          "tenant_payment.id as payment_id",
          "tenant_payment.plan",
          "tenant_payment.state",
          "tenant_payment.subscription_id",
          "tenant_payment.payment_provider",
          "tenant_payment.billing_email",
          "tenant_payment.payment_status",
          "tenant_payment.current_period_start",
          "tenant_payment.current_period_end",
          "tenant_payment.canceled_at",
          "tenant_payment.trial_end",
          "tenant_payment.payment_metadata",
          "tenant_payment.valid_from as payment_valid_from",
          "tenant_payment.created_at as payment_created_at",
          "tenant_payment.updated_at as payment_updated_at",
        ])
        .from("tenant")
        .leftJoin("tenant_payment", function () {
          this.on("tenant.id", "=", "tenant_payment.tenant_id").andOnNull(
            "tenant_payment.valid_to"
          );
        })
    );
  });

  // Drop state and plan columns from tenant table
  await knex.schema.table("tenant", (t) => {
    t.dropColumn("state");
    t.dropColumn("plan");
  });
}

/**
 * Reverts the migration by restoring state and plan columns to tenant table,
 * dropping the tenant_payment_current view and tenant_payment table.
 */
export async function down(knex: Knex) {
  // Restore state and plan columns to tenant table
  await knex.schema.table("tenant", (t) => {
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
  });

  // Migrate current plan/state back from tenant_payment to tenant
  await knex.raw(`
    UPDATE tenant t
    SET 
      plan = tp.plan,
      state = tp.state
    FROM tenant_payment tp
    WHERE t.id = tp.tenant_id
      AND tp.valid_to IS NULL;
  `);

  // Drop view and table
  await knex.schema.dropView("tenant_payment_current");
  await knex.schema.dropTable("tenant_payment");

  // Drop payment_status enum if it exists
  await knex.raw(`
    DO $$
    BEGIN
      IF EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
                 WHERE n.nspname = 'public' AND t.typname = 'payment_status') THEN
        DROP TYPE public.payment_status;
      END IF;
    END $$;
  `);
}

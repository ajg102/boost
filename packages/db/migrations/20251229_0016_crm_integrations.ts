import type { Knex } from "knex";

/**
 * Creates CRM integration tables for connecting tenants with external CRM systems.
 *
 * Creates:
 * - crm_provider: Available CRM providers (HubSpot, Monday, Salesforce, etc.)
 * - tenant_crm_config: OAuth credentials and configuration for tenant-CRM connections
 * - integration: Configuration for form-to-CRM data sync rules
 * - integration_status: Status tracking for integration execution attempts
 */
export async function up(knex: Knex) {
  // 1. Create crm_providers table (no dependencies)
  await knex.schema.createTable("crm_provider", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.string("name").notNullable();
    t.string("client_id").notNullable();
    t.binary("client_secret").notNullable();
    t.boolean("is_active").notNullable().defaultTo(true);
    t.string("redirect_url").notNullable();
    t.string("oauth_url").notNullable();
    t.string("api_version").nullable();
    t.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    t.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());

    t.unique(["name", "client_id"]);
  });

  // 2. Create tenant_crm_config table (depends on tenant and crm_provider)
  await knex.schema.createTable("tenant_crm_config", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    t.uuid("crm_provider_id")
      .notNullable()
      .references("id")
      .inTable("crm_provider")
      .onDelete("CASCADE");
    t.binary("access_token").notNullable();
    t.binary("refresh_token").nullable();
    t.timestamp("expires_at").nullable();
    t.specificType("state", "citext").notNullable().defaultTo("active");
    t.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    t.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());

    // Ensure one active config per tenant-provider combination
    t.unique(["tenant_id", "crm_provider_id"]);
  });

  // 3. Create integration table (depends on tenant, form, and tenant_crm_config)
  await knex.schema.createTable("integration", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    t.uuid("form_id").notNullable().references("id").inTable("form").onDelete("CASCADE");
    t.uuid("crm_config_id")
      .notNullable()
      .references("id")
      .inTable("tenant_crm_config")
      .onDelete("CASCADE");
    t.string("name").nullable(); // User-friendly name for the integration
    t.text("description").nullable(); // Optional description
    t.boolean("is_active").notNullable().defaultTo(true);
    t.specificType("event_type", "citext").notNullable();
    t.string("target_id").notNullable();
    t.jsonb("mappings").notNullable().defaultTo(knex.raw(`'[]'::jsonb`));
    t.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    t.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
  });

  // 4. Create integration_status table (depends on integration and tenant_crm_config)
  await knex.schema.createTable("integration_status", (t) => {
    t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    t.uuid("integration_id")
      .notNullable()
      .references("id")
      .inTable("integration")
      .onDelete("CASCADE");
    t.uuid("crm_config_id")
      .notNullable()
      .references("id")
      .inTable("tenant_crm_config")
      .onDelete("CASCADE");
    t.timestamp("triggered_at").notNullable().defaultTo(knex.fn.now());
    t.specificType("state", "citext").notNullable().defaultTo("pending");
    t.jsonb("details").notNullable().defaultTo(knex.raw(`'{}'::jsonb`));
    t.text("error_message").nullable();
    t.timestamp("completed_at").nullable();
    t.jsonb("payload").notNullable().defaultTo(knex.raw(`'{}'::jsonb`));
    t.integer("integration_attempt_number").notNullable().defaultTo(1);
  });
}

/**
 * Drops the CRM integration tables.
 */
export async function down(knex: Knex) {
  await knex.schema.dropTableIfExists("integration_status");
  await knex.schema.dropTableIfExists("integration");
  await knex.schema.dropTableIfExists("tenant_crm_config");
  await knex.schema.dropTableIfExists("crm_provider");
}

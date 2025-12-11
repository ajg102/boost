import type { Knex } from "knex";

/**
 * Creates the tenant_resource table for storing tenant-scoped resources.
 * Resources can be files (uploaded to S3) or external links.
 * Supports various types: templates, videos, articles, courses, tools, etc.
 */
export async function up(knex: Knex) {
  // Create resource_type enum
  await knex.raw(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
                     WHERE n.nspname = 'public' AND t.typname = 'resource_type') THEN
        CREATE TYPE public.resource_type AS ENUM (
          'template',
          'video',
          'article',
          'course',
          'tool',
          'document',
          'other'
        );
      END IF;
    END $$;
  `);

  await knex.schema.createTable("tenant_resource", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");

    // Basic resource information
    table.text("title").notNullable();
    table.text("description").nullable();
    table.specificType("tags", "citext[]").notNullable().defaultTo(knex.raw("ARRAY[]::citext[]"));
    table
      .enu("type", null, {
        useNative: true,
        enumName: "resource_type",
        existingType: true,
        schemaName: "public",
      })
      .notNullable();

    // File upload support (S3)
    table.text("s3_key").nullable().comment("S3 key for uploaded file");
    table
      .text("s3_url")
      .nullable()
      .comment(
        "API endpoint URL for downloading the file (e.g., /api/tenant/{slug}/resources/{id}/download)"
      );
    table.text("file_name").nullable().comment("Original filename");
    table.text("mime_type").nullable().comment("MIME type of the file");
    table.bigInteger("file_size_bytes").nullable().comment("File size in bytes");

    // External link support
    table.text("external_url").nullable().comment("External resource URL");

    // Visibility
    table
      .boolean("is_public")
      .notNullable()
      .defaultTo(false)
      .comment("Whether the resource is public");
    table
      .boolean("is_featured")
      .notNullable()
      .defaultTo(false)
      .comment("Whether the resource is featured");
    table
      .boolean("is_archived")
      .notNullable()
      .defaultTo(false)
      .comment("Whether the resource is archived");

    // Audit fields
    table
      .uuid("created_by_user_id")
      .nullable()
      .references("id")
      .inTable("user")
      .onDelete("SET NULL");
    table
      .uuid("updated_by_user_id")
      .nullable()
      .references("id")
      .inTable("user")
      .onDelete("SET NULL");
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());

    // Indexes
    table.index(["tenant_id"]);
    table.index(["tenant_id", "type"]);
    table.index(["tenant_id", "created_at"]);
    // GIN index for array search on tags
    table.index(["tags"], "idx_tenant_resource_tags", "gin");
  });

  // Ensure either file or external URL is provided
  // Add check constraint after table creation using raw SQL
  await knex.raw(`
    ALTER TABLE tenant_resource
    ADD CONSTRAINT tenant_resource_file_or_url_check
    CHECK ((s3_key IS NOT NULL) OR (external_url IS NOT NULL));
  `);
}

/**
 * Reverts the migration by dropping the tenant_resource table and resource_type enum.
 */
export async function down(knex: Knex) {
  await knex.schema.dropTableIfExists("tenant_resource");
}

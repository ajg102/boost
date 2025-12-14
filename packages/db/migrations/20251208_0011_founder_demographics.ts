import { Knex } from "knex";

export async function up(knex: Knex) {
  await knex.schema.createTable("founder_profile", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    table.uuid("user_id").notNullable().references("id").inTable("user").onDelete("CASCADE");

    // Demographic data
    table.string("gender").nullable();
    table.string("ethnicity").nullable();
    table.string("education").nullable();
    table.string("country_code", 3).nullable();
    table.string("region_code", 10).nullable();
    table.string("city").nullable();
    table.string("zip_code").nullable();
    table.string("address").nullable();
    table.string("phone_number").nullable();
    table.date("date_of_birth").nullable();

    // Timestamps
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());

    // Ensure one demographic record per tenant-user pair
    table.unique(["tenant_id", "user_id"]);
  });

  // Create company table - anonymized company information
  await knex.schema.createTable("founder_venture", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.text("name").notNullable();
    table.text("description").nullable();
    table.text("website_url").nullable();

    table.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    table
      .uuid("founder_id")
      .notNullable()
      .references("id")
      .inTable("founder_profile")
      .onDelete("CASCADE");

    // Anonymized company data
    table.text("industry").nullable(); // e.g., "Technology/Software", "Healthcare"
    table.text("industry_category").nullable(); // More specific category
    table.text("business_type").nullable(); // e.g., "B2B SaaS", "E-commerce"
    table.specificType("company_stage", "citext").nullable(); // e.g., "idea", "startup", "early_stage", "growth", "established"
    table.specificType("company_size", "citext").nullable(); // e.g., "solo", "2-5", "6-10", "11-50", "50+"

    // Anonymized financial data (ranges, not exact values)
    table.specificType("revenue_range", "citext").nullable(); // e.g., "0-10k", "10k-50k", "50k-100k", "100k-500k", "500k+"
    table.specificType("funding_stage", "citext").nullable(); // e.g., "bootstrapped", "pre_seed", "seed", "series_a", "series_b+"
    table.specificType("funding_amount_range", "citext").nullable(); // e.g., "0-50k", "50k-250k", "250k-1m", "1m+"

    // Geographic data (anonymized to region level)
    table.string("country_code", 3).nullable(); // ISO country code
    table.string("region_code", 10).nullable(); // State/province code
    table.text("city").nullable(); // City name (acceptable for anonymization)

    // Business model and metrics
    table.text("revenue_model").nullable(); // e.g., "subscription", "one-time", "marketplace"
    table.integer("customer_count_range_min").nullable(); // Anonymized range
    table.integer("customer_count_range_max").nullable();
    table.boolean("has_traction").nullable().defaultTo(false);
    table.text("traction_description").nullable(); // Anonymized description

    // Timestamps
    table.timestamp("founded_year").nullable(); // Year only, not exact date
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
  });

  // Create founder_document table - documents/attachments for founder profiles
  await knex.schema.createTable("founder_document", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    table
      .uuid("founder_profile_id")
      .notNullable()
      .references("id")
      .inTable("founder_profile")
      .onDelete("CASCADE");
    table
      .uuid("uploaded_by_user_id")
      .notNullable()
      .references("id")
      .inTable("user")
      .onDelete("CASCADE");

    // Document metadata
    table.text("name").notNullable(); // Original filename
    table.text("s3_key").notNullable(); // S3 key for the file
    table.text("mime_type").notNullable();
    table.bigInteger("size_bytes").notNullable();
    table.text("md5_hash").nullable(); // For deduplication

    // Document categorization
    table.specificType("document_type", "citext").nullable(); // e.g., "resume", "pitch_deck", "financial_statement", "contract", "other"
    table.text("description").nullable();
    table.jsonb("tags_json").notNullable().defaultTo(knex.raw(`'[]'::jsonb`));

    // Timestamps
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
  });

  // Create founder_action_item table - action items for founder profiles
  await knex.schema.createTable("founder_action_item", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    table
      .uuid("founder_profile_id")
      .notNullable()
      .references("id")
      .inTable("founder_profile")
      .onDelete("CASCADE");
    table
      .uuid("created_by_user_id")
      .notNullable()
      .references("id")
      .inTable("user")
      .onDelete("CASCADE");
    table
      .uuid("assigned_to_user_id")
      .nullable()
      .references("id")
      .inTable("user")
      .onDelete("SET NULL");

    // Action item details
    table.text("title").notNullable();
    table.text("description").nullable();
    table.specificType("status", "citext").notNullable().defaultTo("pending"); // pending, in_progress, completed, cancelled
    table.integer("priority").notNullable().defaultTo(0); // 0 = normal, 1 = high, 2 = urgent
    table.timestamp("due_at").nullable();
    table.timestamp("completed_at").nullable();

    // Metadata
    table.jsonb("metadata_json").notNullable().defaultTo(knex.raw(`'{}'::jsonb`));
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
  });

  // Create founder_note table - comments/notes on founder profiles
  await knex.schema.createTable("founder_note", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    table
      .uuid("founder_profile_id")
      .notNullable()
      .references("id")
      .inTable("founder_profile")
      .onDelete("CASCADE");
    table
      .uuid("created_by_user_id")
      .notNullable()
      .references("id")
      .inTable("user")
      .onDelete("CASCADE");

    // Note content (similar to submission_comment structure)
    table.jsonb("content_json").notNullable().defaultTo(knex.raw(`'{}'::jsonb`)); // Rich text content
    table.text("plain_text").notNullable(); // Plain text version for search
    table.jsonb("mentions_json").notNullable().defaultTo(knex.raw(`'[]'::jsonb`)); // @mentions
    table.jsonb("attachments_json").notNullable().defaultTo(knex.raw(`'[]'::jsonb`)); // S3 keys for attachments

    // Threading support (for replies)
    table
      .uuid("parent_note_id")
      .nullable()
      .references("id")
      .inTable("founder_note")
      .onDelete("CASCADE");
    table
      .uuid("root_note_id")
      .nullable()
      .references("id")
      .inTable("founder_note")
      .onDelete("CASCADE");
    table.integer("depth").nullable().defaultTo(0); // 0 = root note, 1+ = reply

    // Note type and visibility
    table.specificType("note_type", "citext").notNullable().defaultTo("note"); // note, internal, public
    table.jsonb("tags_json").notNullable().defaultTo(knex.raw(`'[]'::jsonb`));

    // Timestamps
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex) {
  await knex.schema.dropTableIfExists("founder_note");
  await knex.schema.dropTableIfExists("founder_action_item");
  await knex.schema.dropTableIfExists("founder_document");
  await knex.schema.dropTableIfExists("founder_venture");
  await knex.schema.dropTableIfExists("founder_profile");
}

import type { Knex } from "knex";

export async function up(knex: Knex) {
  await knex.schema.createTable("submission_comment", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table
      .uuid("form_submission_id")
      .notNullable()
      .references("id")
      .inTable("form_submission")
      .onDelete("CASCADE");
    table.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    table
      .uuid("created_by_user_id")
      .notNullable()
      .references("id")
      .inTable("user")
      .onDelete("CASCADE");
    table.jsonb("content_json").notNullable().defaultTo(knex.raw(`'{}'::jsonb`));
    table.text("plain_text").notNullable();
    table.jsonb("mentions_json").notNullable().defaultTo(knex.raw(`'[]'::jsonb`));
    table.jsonb("attachments_json").notNullable().defaultTo(knex.raw(`'[]'::jsonb`));
    // Threading support: nullable columns for nested/threaded replies
    table
      .uuid("parent_comment_id")
      .nullable()
      .references("id")
      .inTable("submission_comment")
      .onDelete("CASCADE");
    table
      .uuid("root_comment_id")
      .nullable()
      .references("id")
      .inTable("submission_comment")
      .onDelete("CASCADE");
    table.integer("depth").nullable().defaultTo(0); // 0 = root comment, 1+ = nested reply
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.raw(
    `CREATE INDEX IF NOT EXISTS submission_comment_submission_idx ON submission_comment(form_submission_id uuid_ops)`
  );
  await knex.schema.raw(
    `CREATE INDEX IF NOT EXISTS submission_comment_tenant_idx ON submission_comment(tenant_id uuid_ops)`
  );
  await knex.schema.raw(
    `CREATE INDEX IF NOT EXISTS submission_comment_created_at_idx ON submission_comment(created_at timestamptz_ops)`
  );
  await knex.schema.raw(
    `CREATE INDEX IF NOT EXISTS submission_comment_parent_idx ON submission_comment(parent_comment_id uuid_ops)`
  );
  await knex.schema.raw(
    `CREATE INDEX IF NOT EXISTS submission_comment_root_idx ON submission_comment(root_comment_id uuid_ops)`
  );
}

export async function down(knex: Knex) {
  await knex.schema.dropTable("submission_comment");
}

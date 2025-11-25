import type { Knex } from "knex";

export async function up(knex: Knex) {
  await knex.schema.createTable("workflow", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.string("name").notNullable();
    table.text("description").nullable();
    table.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    table.unique(["tenant_id", "name"]);
  });

  await knex.schema.createTable("workflow_credential", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.uuid("tenant_id").notNullable().references("id").inTable("tenant").onDelete("CASCADE");
    table.string("type").notNullable();
    table.string("value").notNullable();
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("workflow_node", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table
      .uuid("workflow_id")
      .notNullable()
      .references("id")
      .inTable("workflow")
      .onDelete("CASCADE");
    table.string("type").notNullable();
    table.string("variable_name").notNullable();
    table.jsonb("position").notNullable();
    table.jsonb("data").notNullable();
    table
      .uuid("credential_id")
      .nullable()
      .references("id")
      .inTable("workflow_credential")
      .onDelete("SET NULL");
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    table.index(["workflow_id"], "workflow_node_workflow_id_idx");
    table.unique(["workflow_id", "variable_name"]);
  });

  await knex.schema.createTable("workflow_edge", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table
      .uuid("workflow_id")
      .notNullable()
      .references("id")
      .inTable("workflow")
      .onDelete("CASCADE");
    table
      .uuid("source_node_id")
      .notNullable()
      .references("id")
      .inTable("workflow_node")
      .onDelete("CASCADE");
    table
      .uuid("target_node_id")
      .notNullable()
      .references("id")
      .inTable("workflow_node")
      .onDelete("CASCADE");
    table.string("from_output").notNullable().defaultTo("main");
    table.string("to_input").notNullable().defaultTo("main");
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    table.index(["workflow_id"], "workflow_edge_workflow_id_idx");
    table.index(["source_node_id"], "workflow_edge_source_node_id_idx");
    table.index(["target_node_id"], "workflow_edge_target_node_id_idx");
  });
}

export async function down(knex: Knex) {
  await knex.schema.dropTable("workflow_edge");
  await knex.schema.dropTable("workflow_node");
  await knex.schema.dropTable("workflow_credential");
  await knex.schema.dropTable("workflow");
}

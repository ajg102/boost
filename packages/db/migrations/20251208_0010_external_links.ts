import type { Knex } from "knex";

export async function up(knex: Knex) {
  await knex.schema.alterTable("form_submission", (table) => {
    table
      .uuid("journey_id")
      .nullable()
      .references("id")
      .inTable("journey_session")
      .onDelete("RESTRICT");
    table
      .text("external_system_id")
      .nullable()
      .comment(
        "The ID of the external system that the submission is linked to i.e. Hubspot, Salesforce, etc."
      );
    table
      .text("external_system_name")
      .nullable()
      .comment(
        "The name of the external system that the submission is linked to i.e. Hubspot, Salesforce, etc."
      );
  });

  const existingSubmissions = await knex("form_submission").whereNull("journey_id");
  for (const submission of existingSubmissions) {
    const journeyId = submission.metadata?.journey_session_id;
    if (journeyId) {
      await knex("form_submission").where("id", submission.id).update({
        journey_id: journeyId,
      });
    }
  }
}

export async function down(knex: Knex) {
  await knex.schema.alterTable("form_submission", (table) => {
    table.dropColumn("journey_id");
    table.dropColumn("external_system_id");
    table.dropColumn("external_system_name");
  });
}

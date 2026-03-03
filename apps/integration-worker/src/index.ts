import { FormSubmission, initDao, knex } from "@boost/db";
import { buildIntegrationData, createMappedPayload, getClientMethod } from "@boost/integrations";
import { SQSEvent } from "aws-lambda";
import "dotenv/config";
import { z } from "zod";
import formatAnswer from "./formatAnswer";

const integrationWorkerPayloadSchema = z.object({
  eventType: z.string(),
  formSubmissionId: z.uuid(),
});

export const handler = async (event: SQSEvent) => {
  const records = event.Records;
  const db = knex();
  const dao = initDao(db);
  for (const record of records) {
    try {
      const body = JSON.parse(record.body);
      const payload = integrationWorkerPayloadSchema.parse(body);
      const formSubmission = await db("form_submission")
        .where("id", payload.formSubmissionId)
        .first<FormSubmission>();
      if (!formSubmission) {
        console.error({ message: "Form submission not found" });
        continue;
      }
      const integrations = await db("integration")
        .where("event_type", payload.eventType)
        .where("form_id", formSubmission.form_id)
        .where("is_active", true);
      if (!integrations.length) {
        console.log({ message: "No integrations found" });
        continue;
      }

      const [user, form, tenant] = await Promise.all([
        dao.user.getById(formSubmission.user_id),
        dao.form.getById(formSubmission.form_id),
        dao.tenant.getTenantById(formSubmission.tenant_id),
      ]);

      if (!user || !form || !tenant) {
        console.error({ message: "User, form, or tenant not found" });
        continue;
      }

      const answers: Record<string, unknown> = {};
      if (formSubmission && formSubmission.journey_id) {
        const data = await db("form_answer")
          .where("journey_session_id", formSubmission.journey_id)
          .where("tenant_id", tenant.id)
          .where("form_id", form.id)
          .select("*");

        data.forEach((answer) => formatAnswer(answer, answers));
      }
      const integrationData = buildIntegrationData({
        answers,
        user,
        form,
        tenant,
        formSubmission,
      });
      for (const integration of integrations) {
        const mappedPayload = createMappedPayload(integrationData, integration);
        const connection = await dao.integrations.getById(integration.crm_config_id);
        if (!connection) {
          console.error("no connection found");
          continue;
        }
        const clientMethod = getClientMethod(connection, integration.target_id);
        const result = await clientMethod(mappedPayload);
        console.log({ result });
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    } catch (error) {
      console.error({ error, message: "Failed to process SQS record" });
      continue;
    }
  }
};

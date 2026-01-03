"use server";

import { auth } from "auth";
import {
  IntegrationConfigurationFormData,
  integrationConfigurationSchema,
} from "models/tenant/integrations.zod";

import { FormId, initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { AppError, safeAction } from "models/error";
const createIntegration = async (input: IntegrationConfigurationFormData) => {
  const session = await auth();
  return safeAction(
    async () => {
      if (!session) {
        return AppError.unauthorized();
      }

      const { name, triggerEvent, formId, connectionId, targetId, mappings } =
        integrationConfigurationSchema.parse(input);

      const db = knex();
      const dao = initDao(db);
      const connection = await dao.integrations.getById(connectionId);
      if (!connection) {
        return AppError.notFound("Connection not found");
      }

      const openfga = new OpenFgaDao();
      const allowed = await openfga.check({
        user: user(session.user.id),
        relation: "editor",
        object: obj("tenant", connection.tenant_id),
      });
      if (!allowed) {
        return AppError.forbidden("You do not have permission to create integrations", {
          safeMessage: "You do not have permission to create integrations",
        });
      }

      const [newIntegration] = await dao.integrations.createIntegration({
        tenant_id: connection.tenant_id,
        form_id: formId as FormId,
        crm_config_id: connection.id,
        name: name,
        event_type: triggerEvent ?? "form_submission",
        mappings: JSON.stringify(mappings),
        target_id: targetId,
      });
      if (!newIntegration) {
        return AppError.internal("Failed to create integration");
      }

      return newIntegration;
    },
    {
      params: input,
      metricName: "action.integrations.createIntegration",
      session,
    }
  );
};

export default createIntegration;

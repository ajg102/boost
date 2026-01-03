"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";

interface DeleteIntegrationInput {
  id: string;
}

export async function deleteIntegration(input: DeleteIntegrationInput) {
  const session = await auth();
  return safeAction(
    async () => {
      if (!session) {
        return AppError.unauthorized();
      }

      const db = knex();
      const dao = initDao(db);

      const integration = await dao.integrations.getIntegrationById(input.id);

      if (!integration) {
        return AppError.notFound("Integration not found");
      }

      const openfga = new OpenFgaDao();
      const allowed = await openfga.check({
        user: user(session.user.id),
        relation: "editor",
        object: obj("tenant", integration.tenant_id),
      });

      if (!allowed) {
        return AppError.forbidden();
      }

      await dao.integrations.deleteIntegration(input.id);

      return { success: true };
    },
    {
      session,
      metricName: "action.integrations.deleteIntegration",
      params: {
        id: input.id,
      },
    }
  );
}

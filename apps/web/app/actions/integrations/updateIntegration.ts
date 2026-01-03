"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";

interface UpdateIntegrationInput {
  id: string;
  is_active: boolean;
}

export async function updateIntegration(input: UpdateIntegrationInput) {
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

      await dao.integrations.updateIntegration(input.id, {
        is_active: input.is_active,
      });

      return { success: true };
    },
    {
      session,
      metricName: "action.integrations.updateIntegration",
      params: {
        id: input.id,
        is_active: input.is_active,
      },
    }
  );
}

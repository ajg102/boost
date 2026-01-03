"use server";

import { initDao, knex } from "@boost/db";
import { getClientMethod } from "@boost/integrations";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";

interface TestIntegrationInput {
  connectionId: string;
  targetId: string;
  payload: Record<string, any>;
}

/**
 * Placeholder action for testing an integration.
 * This will be implemented with the actual test logic in a future step.
 *
 * @param input - The test integration input containing connectionId, targetId, and payload
 * @returns Success or error result
 */
export async function testIntegration(input: TestIntegrationInput) {
  const session = await auth();
  return safeAction(
    async () => {
      if (!session) {
        return AppError.unauthorized();
      }

      const db = knex();
      const dao = initDao(db);
      const connection = await dao.integrations.getById(input.connectionId);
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
        return AppError.forbidden();
      }

      const clientMethod = getClientMethod(connection, input.targetId);

      const result = await clientMethod(input.payload);

      if (!result) return AppError.internal("Failed to create contact");

      return result;
    },
    {
      session,
      metricName: "action.integrations.testIntegration",
      params: {
        connectionId: input.connectionId,
        targetId: input.targetId,
        payload: input.payload,
      },
    }
  );
}

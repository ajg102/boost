"use server";

import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { inngest } from "services/inngest/client";

export async function startExecution(workflowId: string, payload: Record<string, unknown> = {}) {
  const session = await auth();
  return safeAction(
    async () => {
      if (!session || !session.user.id) {
        return AppError.unauthorized("Unauthorized");
      }

      await inngest.send({
        name: "workflow/execute",
        data: {
          workflowId,
          session: {
            id: session.id,
            userId: session.user.id,
            // No PII fields
          },
          ...payload,
        },
      });
    },
    {
      session,
      metricName: "workflow.startExecution",
      params: {
        workflowId,
      },
    }
  );
}

"use server";

import { initDao, knex, WorkflowInitializer, WorkflowNodeInitializer } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { z } from "zod";

const createWorkflowSchema = z.object({
  tenantId: z.string(),
  name: z.string(),
  description: z.string().optional(),
});

type CreateWorkflowInput = z.infer<typeof createWorkflowSchema>;

export async function createWorkflow(input: CreateWorkflowInput) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantId, name, description } = createWorkflowSchema.parse(input);

      if (!session) {
        return AppError.unauthorized("Unauthorized");
      }

      const db = knex();
      const dao = initDao(db);

      const tenant = await dao.tenant.getTenantById(tenantId);
      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }
      const openfga = new OpenFgaDao();
      const canCreateWorkflow = await openfga.check({
        user: user(session.user.id),
        relation: "editor",
        object: obj("tenant", tenant.id),
      });
      if (!canCreateWorkflow) {
        return AppError.unauthorized("You do not have permission to create workflows");
      }

      const result = await db.transaction(async (trx) => {
        const [workflow] = await trx<WorkflowInitializer>("workflow")
          .insert({
            name: name,
            tenant_id: tenant.id,
            description: description ?? null,
          })
          .returning("*");

        // create a default node
        await trx<WorkflowNodeInitializer>("workflow_node").insert({
          workflow_id: workflow.id,
          type: "initial",
          variable_name: "initial",
          position: { x: 0, y: 0 },
          data: {
            label: "Initial",
          },
        });
        return workflow;
      });
      return result;
    },
    {
      params: input,
      metricName: "action.workflow.createWorkflow",
      session: session,
    }
  );
}

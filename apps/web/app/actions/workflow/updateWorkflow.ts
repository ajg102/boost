"use server";

import {
  initDao,
  knex,
  WorkflowEdgeInitializer,
  WorkflowId,
  WorkflowMutator,
  WorkflowNodeId,
  WorkflowNodeInitializer,
} from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";

import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const updateWorkflowSchema = z.object({
  workflowId: z.string(),
  nodes: z.array(
    z.object({
      id: z.string(),
      type: z.string().nullish(),
      position: z.object({
        x: z.number(),
        y: z.number(),
      }),
      data: z.record(z.string(), z.any()),
    })
  ),
  edges: z.array(
    z.object({
      id: z.string(),
      source: z.string(),
      target: z.string(),
      sourceHandle: z.string().nullish(),
      targetHandle: z.string().nullish(),
    })
  ),
});

export async function updateWorkflow(input: z.infer<typeof updateWorkflowSchema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { workflowId, nodes, edges } = updateWorkflowSchema.parse(input);

      if (!session) {
        return AppError.unauthorized("Unauthorized");
      }

      const db = knex();
      const dao = initDao(db);
      const workflow = await db("workflow").where("id", workflowId).first();
      if (!workflow) {
        return AppError.notFound("Workflow not found");
      }

      const tenant = await dao.tenant.getTenantById(workflow.tenant_id);
      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      const openfga = new OpenFgaDao();
      const canUpdateWorkflow = await openfga.check({
        user: user(session.user.id),
        relation: "editor",
        object: obj("tenant", tenant.id),
      });
      if (!canUpdateWorkflow) {
        return AppError.unauthorized("You do not have permission to update this workflow", {
          safeMessage: "You do not have permission to update this workflow",
        });
      }

      const result = await db.transaction(async (trx) => {
        // first delete all existing nodes and edges
        await trx("workflow_node").where("workflow_id", workflowId).delete();
        await trx("workflow_edge").where("workflow_id", workflowId).delete();

        // then create new nodes and edges
        if (nodes.length > 0) {
          await trx<WorkflowNodeInitializer>("workflow_node").insert(
            nodes.map((node) => ({
              workflow_id: workflowId as WorkflowId,
              type: node.type ?? "",
              position: node.position,
              variable_name: node.data.variableName || node.id.split("-")[0],
              data: node.data,
              id: node.id as WorkflowNodeId,
            }))
          );
        } else {
          // create a default node
          await trx<WorkflowNodeInitializer>("workflow_node").insert({
            workflow_id: workflow.id,
            type: "initial",
            position: { x: 0, y: 0 },
            data: {
              label: "Initial",
            },
          });
        }
        if (edges.length > 0) {
          await trx<WorkflowEdgeInitializer>("workflow_edge").insert(
            edges.map((edge) => ({
              workflow_id: workflowId as WorkflowId,
              source_node_id: edge.source as WorkflowNodeId,
              target_node_id: edge.target as WorkflowNodeId,
              from_output: edge.sourceHandle || "main",
              to_input: edge.targetHandle || "main",
            }))
          );
        }

        const [updatedWorkflow] = await trx<WorkflowMutator>("workflow")
          .where("id", workflowId)
          .update({
            updated_at: new Date(),
          })
          .returning("*");

        return updatedWorkflow;
      });

      if (result instanceof AppError) {
        return result;
      }

      revalidatePath(`/t/${tenant.slug}/workflows/${workflowId}`, "page");

      return result;
    },
    {
      params: input,
      metricName: "action.workflow.updateWorkflow",
      session: session,
    }
  );
}

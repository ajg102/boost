import { knex, Workflow, WorkflowEdge, WorkflowNode } from "@boost/db";
import { NodeType } from "components/workflow-editor/node-factory";
import { NonRetriableError } from "inngest";
import { httpRequestChannel } from "../channels/http-request-channel";
import { mondayBoardChannel } from "../channels/monday-board-channel";
import { inngest } from "../client";
import { getExecutor } from "../factory";
import { WorkflowExecutorData } from "../types";
import { topologicalSort } from "../utils";

export const executeWorkflow = inngest.createFunction(
  { id: "execute-workflow" },
  { event: "workflow/execute", channels: [httpRequestChannel(), mondayBoardChannel()] },
  async ({ event, step, publish }) => {
    const db = knex();
    const workflowId = event.data.workflowId;
    const session = event.data.session;
    if (!workflowId || !session) {
      throw new NonRetriableError("Workflow ID and session are required");
    }
    const { nodes: sortedNodes, workflow } = await step.run("prepare-workflow", async () => {
      const workflow = await db<Workflow>("workflow").where("id", workflowId).first();
      if (!workflow) {
        throw new NonRetriableError(`Workflow not found: ${workflowId}`);
      }
      const nodes = await db<WorkflowNode>("workflow_node")
        .where("workflow_id", workflow.id)
        .select("*");
      const edges = await db<WorkflowEdge>("workflow_edge")
        .where("workflow_id", workflow.id)
        .select("*");
      return { nodes: topologicalSort(nodes, edges), workflow };
    });

    let context = event.data ?? {};
    context.session = session;
    context.tenantId = workflow.tenant_id;
    context.workflowId = workflow.id;
    for (const node of sortedNodes) {
      const executor = getExecutor(node.type as NodeType);
      context = await executor({
        data: node.data as WorkflowExecutorData,
        nodeId: node.id,
        context,
        step,
        workflowId,
        publish,
      });
    }

    return { workflowId, data: context };
  }
);

import { knex, Workflow, WorkflowEdge, WorkflowNode } from "@boost/db";
import { Edge, Node, XYPosition } from "@xyflow/react";
import { Editor, EditorLoading } from "components/workflow-editor/editor";
import { EditorHeader } from "components/workflow-editor/editor-header";
import { WorkflowEditorProvider } from "components/workflow-editor/workflow-provider";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export type WorkflowData = {
  id: string;
  name: string;
  description: string | null;
  nodes: Node[];
  edges: Edge[];
};

async function WorkflowDetailsPage({ params }: { params: Promise<{ workflowId: string }> }) {
  const { workflowId } = await params;

  const db = knex();
  const workflow = await db<Workflow>("workflow").where("id", workflowId).first();
  if (!workflow) {
    notFound();
  }

  const nodes = await db<WorkflowNode>("workflow_node").where("workflow_id", workflowId);
  const edges = await db<WorkflowEdge>("workflow_edge").where("workflow_id", workflowId);

  const nodeData: Node[] = nodes.map((node) => ({
    id: node.id,
    type: node.type,
    position: node.position as XYPosition,
    data: node.data as Record<string, unknown>,
  }));
  const edgeData: Edge[] = edges.map((edge) => ({
    id: edge.id,
    source: edge.source_node_id,
    target: edge.target_node_id,
    type: "default",
    sourceHandle: edge.from_output,
    targetHandle: edge.to_input,
  }));

  const workflowData: WorkflowData = {
    id: workflowId,
    name: workflow.name,
    description: workflow.description,
    nodes: nodeData,
    edges: edgeData,
  };
  return (
    <WorkflowEditorProvider>
      <div className="flex flex-col h-full">
        <Suspense fallback={<EditorLoading />}>
          <EditorHeader workflow={workflowData} />
          <main className="flex-1">
            <Editor workflow={workflowData} />
          </main>
        </Suspense>
      </div>
    </WorkflowEditorProvider>
  );
}

export default WorkflowDetailsPage;

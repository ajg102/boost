import type { Realtime } from "@inngest/realtime";
import type { GetStepTools, Inngest } from "inngest";

export type WorkflowContext = Record<string, unknown>;
export type StepTools = GetStepTools<Inngest.Any>;
export type WorkflowExecutorData = Record<string, unknown> & { variableName: string };
export interface WorkflowExecutorParams<TData = WorkflowExecutorData> {
  data: TData;
  nodeId: string;
  context: WorkflowContext;
  step: StepTools;
  workflowId: string;
  publish: Realtime.PublishFn;
}

export type WorkflowExecutor<TData = WorkflowExecutorData> = (
  params: WorkflowExecutorParams<TData>
) => Promise<WorkflowContext>;

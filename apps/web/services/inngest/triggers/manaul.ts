import { WorkflowExecutor } from "../types";

type ManualTriggerExecutorParams = {
  variableName: string;
  data?: string;
};
export const manualTrigger: WorkflowExecutor<ManualTriggerExecutorParams> = async ({
  data,
  nodeId,
  context,
  step,
  workflowId,
  publish,
}) => {
  const result = await step.run("manual-trigger", async () => {
    let initialData;
    try {
      initialData = JSON.parse(data.data || "{}");
    } catch (error) {
      console.warn("Initial data is not a valid JSON string");
      if (data.data === "true" || data.data === "false") {
        initialData = Boolean(data.data);
      } else if (data.data === "null") {
        initialData = null;
      } else if (data.data === "undefined") {
        initialData = undefined;
      } else if (!isNaN(Number(data.data))) {
        initialData = Number(data.data);
      } else {
        initialData = data.data;
      }
    }
    return {
      ...context,
      [data.variableName]: initialData,
    };
  });
  return result;
};

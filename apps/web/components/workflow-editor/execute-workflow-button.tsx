import { startExecution } from "app/actions/workflow/startExecution";
import { Button } from "components/ui/button";
import { FlaskConicalIcon } from "lucide-react";
import { isErr } from "models/error/utils";
import { useParams } from "next/navigation";
import { toast } from "sonner";

export const ExecuteWorkflowButton = () => {
  const { workflowId } = useParams<{ workflowId: string }>();
  const onExecuteWorkflow = async () => {
    if (!workflowId) {
      return;
    }
    const result = await startExecution(workflowId);
    if (isErr(result)) {
      toast.error(result.error.message);
      return;
    }
    toast.success("Workflow execution started");
  };
  const isExecuting = false;
  return (
    <Button size="lg" onClick={onExecuteWorkflow} disabled={isExecuting}>
      <FlaskConicalIcon className="size-4" />
      Execute Workflow
    </Button>
  );
};

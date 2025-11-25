"use client";
import { Button } from "components/ui/button";
import { PlusIcon } from "lucide-react";
import { useState } from "react";
import CreateWorkflowDialog from "./create-workflow-dialog";

type WorkflowHeaderProps = {
  tenantId: string;
};

function WorkflowHeader({ tenantId }: WorkflowHeaderProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">Workflows</h1>
        <Button onClick={() => setOpen(true)}>
          <PlusIcon className="size-4" />
          New Workflow
        </Button>
      </div>
      <CreateWorkflowDialog tenantId={tenantId} open={open} onOpenChange={setOpen} />
    </>
  );
}

export default WorkflowHeader;

"use client";

import { WorkflowData } from "app/(tenant)/t/[tenantSlug]/(protected)/dashboard/workflows/[workflowId]/page";
import { updateWorkflow } from "app/actions/workflow/updateWorkflow";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "components/ui/breadcrumb";
import { Button } from "components/ui/button";
import { Input } from "components/ui/input";
import { SaveIcon } from "lucide-react";
import { isErr } from "models/error/utils";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useWorkflowEditor } from "./workflow-provider";

export const EditorSaveButton = ({ workflow }: { workflow: WorkflowData }) => {
  const { workflow: workflowInstance } = useWorkflowEditor();

  const handleSave = async () => {
    if (!workflowInstance) {
      return;
    }

    const nodes = workflowInstance.getNodes();
    const edges = workflowInstance.getEdges();

    const result = await updateWorkflow({
      workflowId: workflow.id,
      nodes,
      edges,
    });

    if (isErr(result)) {
      toast.error(result.error.message);
      return;
    }

    toast.success("Workflow saved successfully");
  };

  return (
    <div className="ml-auto flex items-center gap-2">
      <Button size="sm" onClick={handleSave}>
        <SaveIcon className="size-4 mr-2" />
        Save
      </Button>
    </div>
  );
};

export const EditorNameInput = ({ workflow }: { workflow: WorkflowData }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  useEffect(() => {
    setName(workflow.name);
  }, [workflow.name]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = async () => {
    if (name === workflow.name) {
      setIsEditing(false);
      return;
    }

    try {
      // TODO: update workflow name
    } catch (error) {
      setName(workflow.name);
    } finally {
      setIsEditing(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      handleSave();
    } else if (event.key === "Escape") {
      setName(workflow.name);
      setIsEditing(false);
    }
  };

  if (isEditing) {
    return (
      <Input
        ref={inputRef}
        value={name}
        onKeyDown={handleKeyDown}
        onChange={(e) => setName(e.target.value)}
        onBlur={handleSave}
        readOnly
        className="h-7 w-auto min-w-[100px] px-2"
      />
    );
  }

  return (
    <BreadcrumbItem
      onClick={() => setIsEditing(true)}
      className="cursor-pointer hover:text-foreground transition-colors"
    >
      {workflow.name}
    </BreadcrumbItem>
  );
};

export const EditorBreadcrumbs = ({ workflow }: { workflow: WorkflowData }) => {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link prefetch href="/dashboard/workflows">
              Workflows
            </Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <EditorNameInput workflow={workflow} />
      </BreadcrumbList>
    </Breadcrumb>
  );
};

export const EditorHeader = ({ workflow }: { workflow: WorkflowData }) => {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 bg-background">
      <div className="flex flex-row gap-x-4 w-full items-center">
        <EditorBreadcrumbs workflow={workflow} />
        <EditorSaveButton workflow={workflow} />
      </div>
    </header>
  );
};

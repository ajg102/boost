"use client";
import { ReactFlowInstance } from "@xyflow/react";
import { createContext, useContext, useMemo, useState } from "react";

export const WorkflowEditorContext = createContext<{
  workflow: ReactFlowInstance | null;
  setWorkflow: (workflow: ReactFlowInstance | null) => void;
} | null>(null);

export const WorkflowEditorProvider = ({ children }: { children: React.ReactNode }) => {
  const [workflow, setWorkflow] = useState<ReactFlowInstance | null>(null);
  const value = useMemo(() => ({ workflow, setWorkflow }), [workflow, setWorkflow]);
  return <WorkflowEditorContext.Provider value={value}>{children}</WorkflowEditorContext.Provider>;
};

export const useWorkflowEditor = () => {
  const context = useContext(WorkflowEditorContext);
  if (!context) {
    throw new Error("useWorkflowEditor must be used within a WorkflowEditorProvider");
  }
  return context;
};

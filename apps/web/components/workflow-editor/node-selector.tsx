"use client";

import { useReactFlow } from "@xyflow/react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "components/ui/collapsible";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "components/ui/sheet";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { v4 } from "uuid";

import { Separator } from "components/ui/separator";
import { NodeType } from "./node-factory";
import executionNodes from "./node-types/execution-nodes";
import triggerNodes from "./node-types/trigger-nodes";

export type NodeTypeOption = {
  label: string;
  icon: React.ComponentType<{ className?: string }> | string;
  description: string;
  type: NodeType;
};

interface NodeSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

export function NodeSelector({ open, onOpenChange, children }: NodeSelectorProps) {
  const { setNodes, getNodes, screenToFlowPosition } = useReactFlow();
  const [triggerOpen, setTriggerOpen] = useState(true);
  const [executionOpen, setExecutionOpen] = useState(true);

  const handleNodeSelect = useCallback(
    (nodeType: NodeTypeOption) => {
      if (nodeType.type === NodeType.MANUAL_TRIGGER) {
        const nodes = getNodes();
        const hasManualTrigger = nodes.some((node) => node.type === NodeType.MANUAL_TRIGGER);

        if (hasManualTrigger) {
          toast.error("You can only have one manual trigger");
          return;
        }
      }
      setNodes((nodes) => {
        const hasInitialTrigger = nodes.some((node) => node.type === NodeType.INITIAL);
        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight / 2;

        const flowPosition = screenToFlowPosition({
          x: centerX + (Math.random() - 0.5) * 200,
          y: centerY + (Math.random() - 0.5) * 200,
        });
        const newNode = {
          id: v4(),
          data: {},
          type: nodeType.type,
          position: flowPosition,
        };
        if (hasInitialTrigger) {
          return [newNode];
        }

        return [...nodes, newNode];
      });

      onOpenChange(false);
    },
    [setNodes, getNodes, screenToFlowPosition, onOpenChange]
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Add a node</SheetTitle>
          <SheetDescription>Add a node to your workflow.</SheetDescription>
        </SheetHeader>
        <Separator />
        <Collapsible open={triggerOpen} onOpenChange={setTriggerOpen}>
          <CollapsibleTrigger asChild>
            <SheetHeader className="cursor-pointer hover:bg-muted/50 transition-colors rounded-lg p-2">
              <div className="flex items-center justify-between">
                <div className="flex flex-col items-start">
                  <SheetTitle>What triggers this workflow?</SheetTitle>
                  <SheetDescription>A trigger is a step that starts the workflow.</SheetDescription>
                </div>
                {triggerOpen ? (
                  <ChevronDown className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
            </SheetHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div>
              {triggerNodes.map((node) => {
                const Icon = node.icon;

                return (
                  <div
                    key={node.type}
                    className="w-full justify-start h-auto py-5 px-4 rounded-none cursor-pointer border-l-2 border-transparent hover:border-l-primary"
                    onClick={() => handleNodeSelect(node)}
                  >
                    <div className="flex items-center gap-6 w-full overflow-hidden">
                      {typeof Icon === "string" ? (
                        <img
                          src={Icon}
                          alt={node.label}
                          className="size-5 object-contain rounded-sm"
                        />
                      ) : (
                        <Icon className="size-5" />
                      )}
                      <div className="flex flex-col items-start text-left">
                        <span className="text-sm font-medium">{node.label}</span>
                        <span className="text-xs text-muted-foreground">{node.description}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CollapsibleContent>
        </Collapsible>
        <Separator />
        <Collapsible open={executionOpen} onOpenChange={setExecutionOpen}>
          <CollapsibleTrigger asChild>
            <SheetHeader className="cursor-pointer hover:bg-muted/50 transition-colors rounded-lg p-2">
              <div className="flex items-center justify-between">
                <div className="flex flex-col items-start">
                  <SheetTitle>What actions should be taken?</SheetTitle>
                  <SheetDescription>
                    An action is a step that performs an action in your workflow.
                  </SheetDescription>
                </div>
                {executionOpen ? (
                  <ChevronDown className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
            </SheetHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div>
              {executionNodes.map((node) => {
                const Icon = node.icon;

                return (
                  <div
                    key={node.type}
                    className="w-full justify-start h-auto py-5 px-4 rounded-none cursor-pointer border-l-2 border-transparent hover:border-l-primary"
                    onClick={() => handleNodeSelect(node)}
                  >
                    <div className="flex items-center gap-6 w-full overflow-hidden">
                      {typeof Icon === "string" ? (
                        <img
                          src={Icon}
                          alt={node.label}
                          className="size-5 object-contain rounded-sm"
                        />
                      ) : (
                        <Icon className="size-5" />
                      )}
                      <div className="flex flex-col items-start text-left">
                        <span className="text-sm font-medium">{node.label}</span>
                        <span className="text-xs text-muted-foreground">{node.description}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </SheetContent>
    </Sheet>
  );
}

"use client";

import type { Node, NodeProps } from "@xyflow/react";
import { memo, useState } from "react";
import { BaseExecutionNode } from "../base-execution-node";
import { MondayBoardDialog } from "./dialog";

import { useReactFlow } from "@xyflow/react";
import { FormType } from "./dialog";

type MondayBoardNodeData = {
  boardId?: string;
  groupId?: string;
};
type MondayBoardNodeType = Node<MondayBoardNodeData>;

export const MondayBoardNode = memo((props: NodeProps<MondayBoardNodeType>) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { setNodes } = useReactFlow();

  const nodeStatus = "initial";
  //   const nodeStatus = useNodeStatus({
  //     nodeId: props.id,
  //     channel: HTTP_REQUEST_CHANNEL_NAME,
  //     topic: "status",
  //     refreshToken: getHttpRequestToken,
  //   });

  const handleOpenSettings = () => {
    setDialogOpen(true);
  };

  const handleSubmit = (values: FormType) => {
    setNodes((nodes) =>
      nodes.map((node) => {
        if (node.id === props.id) {
          return {
            ...node,
            data: {
              ...node.data,
              ...values,
            },
          };
        }
        return node;
      })
    );
    setDialogOpen(false);
  };

  const nodeData = props.data;
  const description =
    nodeData?.boardId && nodeData?.groupId ? "Create item in Monday board" : "Not Configured";

  return (
    <>
      <MondayBoardDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleSubmit}
        defaultValues={nodeData}
      />
      <BaseExecutionNode
        {...props}
        icon="/logos/monday.svg"
        name="Monday Board"
        description={description}
        status={nodeStatus}
        onSettings={handleOpenSettings}
        onDoubleClick={handleOpenSettings}
      />
    </>
  );
});

MondayBoardNode.displayName = "MondayBoardNode";

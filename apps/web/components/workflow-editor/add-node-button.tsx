"use client";

import { Button } from "components/ui/button";
import { NodeSelector } from "components/workflow-editor/node-selector";
import { PlusIcon } from "lucide-react";
import { memo, useState } from "react";

export const AddNodeButton = memo(() => {
  const [selectOpen, setSelectorOpen] = useState(false);
  return (
    <NodeSelector open={selectOpen} onOpenChange={setSelectorOpen}>
      <Button
        onClick={() => setSelectorOpen(true)}
        size="icon"
        variant="outline"
        className="bg-gray-200 hover:bg-primary hover:text-white"
      >
        <PlusIcon className="size-4" />
      </Button>
    </NodeSelector>
  );
});

AddNodeButton.displayName = "AddNodeButton";

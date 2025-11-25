"use client";
import { createWorkflow } from "app/actions/workflow/createWorkflow";
import { Button } from "components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "components/ui/dialog";
import { Input } from "components/ui/input";
import { Label } from "components/ui/label";
import { Textarea } from "components/ui/textarea";
import { isErr } from "models/error/utils";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

type CreateWorkflowDialogProps = {
  tenantId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function CreateWorkflowDialog({ tenantId, open, onOpenChange }: CreateWorkflowDialogProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const handleSubmit = async () => {
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }
    const result = await createWorkflow({
      tenantId,
      name,
      description,
    });
    if (isErr(result)) {
      toast.error(result.error.message);
      return;
    }
    toast.success("Workflow created");
    onOpenChange(false);
    setName("");
    setDescription("");
    router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Workflow</DialogTitle>
          <DialogDescription>
            Create a new workflow to automate your business processes.
          </DialogDescription>
        </DialogHeader>
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter workflow name"
        />
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Enter workflow description (optional)"
        />
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </DialogClose>
          <Button type="submit" onClick={handleSubmit}>
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default CreateWorkflowDialog;

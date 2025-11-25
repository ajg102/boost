"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "components/ui/dialog";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const BoostFormSubmissionDialog = ({ open, onOpenChange }: Props) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Boost Form Submission</DialogTitle>
          <DialogDescription>Journey created in Boost</DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <p className="text-muted-foreground">
            Used to trigger the workflow when a journey is created in Boost, no configuration
            necessary.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

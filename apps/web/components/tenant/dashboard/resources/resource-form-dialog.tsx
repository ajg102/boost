"use client";

import type { TenantResource } from "@boost/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "components/ui/dialog";
import { ResourceForm } from "./resource-form";

interface ResourceFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenantSlug: string;
  resource?: TenantResource | null;
  onSuccess?: (resource: TenantResource) => void;
}

/**
 * Dialog wrapper for the resource form.
 */
export function ResourceFormDialog({
  open,
  onOpenChange,
  tenantSlug,
  resource,
  onSuccess,
}: ResourceFormDialogProps) {
  const handleSuccess = (updatedResource: TenantResource) => {
    onSuccess?.(updatedResource);
    onOpenChange(false);
  };

  const handleCancel = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{resource ? "Edit Resource" : "Create Resource"}</DialogTitle>
          <DialogDescription>
            {resource
              ? "Update the resource details below."
              : "Add a new resource to your organization. You can upload a file or provide an external link."}
          </DialogDescription>
        </DialogHeader>
        <ResourceForm
          tenantSlug={tenantSlug}
          resource={resource}
          onSuccess={handleSuccess}
          onCancel={handleCancel}
        />
      </DialogContent>
    </Dialog>
  );
}

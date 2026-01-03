"use client";

import { Integration } from "@boost/db";
import { deleteIntegration } from "app/actions/integrations/deleteIntegration";
import { updateIntegration } from "app/actions/integrations/updateIntegration";
import { Button } from "components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "components/ui/dialog";
import { Switch } from "components/ui/switch";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import ProviderIcon from "./providers/icon";

interface IntegrationsListProps {
  integrations: (Integration & { form_name: string; provider_name: string })[];
}

export function IntegrationsList({ integrations: initialIntegrations }: IntegrationsListProps) {
  const [integrations, setIntegrations] = useState(initialIntegrations);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [integrationToDelete, setIntegrationToDelete] = useState<string | null>(null);
  const [updatingIds, setUpdatingIds] = useState<Set<string>>(new Set());

  const handleToggleActive = async (id: string, currentValue: boolean) => {
    setUpdatingIds((prev) => new Set(prev).add(id));
    try {
      const result = await updateIntegration({
        id,
        is_active: !currentValue,
      });

      if (result.ok) {
        setIntegrations((prev) =>
          prev.map((integration) =>
            integration.id === id ? { ...integration, is_active: !currentValue } : integration
          )
        );
        toast.success(`Integration ${!currentValue ? "activated" : "deactivated"}`);
      } else {
        toast.error(result.error?.message || "Failed to update integration");
      }
    } catch (error) {
      toast.error("An error occurred while updating the integration");
    } finally {
      setUpdatingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleDeleteClick = (id: string) => {
    setIntegrationToDelete(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!integrationToDelete) return;

    setUpdatingIds((prev) => new Set(prev).add(integrationToDelete));
    try {
      const result = await deleteIntegration({ id: integrationToDelete });

      if (result.ok) {
        setIntegrations((prev) =>
          prev.filter((integration) => integration.id !== integrationToDelete)
        );
        toast.success("Integration deleted successfully");
        setDeleteDialogOpen(false);
        setIntegrationToDelete(null);
      } else {
        toast.error(result.error?.message || "Failed to delete integration");
      }
    } catch (error) {
      toast.error("An error occurred while deleting the integration");
    } finally {
      setUpdatingIds((prev) => {
        const next = new Set(prev);
        next.delete(integrationToDelete);
        return next;
      });
    }
  };

  if (integrations.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p>No integrations configured yet.</p>
        <p className="text-sm mt-2">Create your first integration to get started.</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-2">
        {integrations.map((integration) => (
          <div
            key={integration.id}
            className="flex items-center gap-4 p-4 bg-white border border-gray-200 rounded-lg hover:border-gray-300 transition-colors"
          >
            {/* Provider Icon */}
            <div className="shrink-0 w-10 h-10 flex items-center justify-center rounded-md bg-gray-50">
              <ProviderIcon
                provider={integration.provider_name.toLowerCase()}
                svgProps={{ className: "w-6 h-6" }}
              />
            </div>

            {/* Title with Form Name */}
            <div className="flex-1 min-w-0">
              <div className="font-medium text-gray-900">
                {integration.name || "Unnamed Integration"}
              </div>
              <div className="text-sm text-gray-500">
                {integration.form_name} • {integration.provider_name}
              </div>
            </div>

            {/* Switch */}
            <div className="shrink-0">
              <Switch
                checked={integration.is_active}
                onCheckedChange={() => handleToggleActive(integration.id, integration.is_active)}
                disabled={updatingIds.has(integration.id)}
              />
            </div>

            {/* Delete Button */}
            <div className="shrink-0">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleDeleteClick(integration.id)}
                disabled={updatingIds.has(integration.id)}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Integration</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this integration? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false);
                setIntegrationToDelete(null);
              }}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteConfirm}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

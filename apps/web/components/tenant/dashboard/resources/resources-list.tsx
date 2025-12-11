"use client";

import type { TenantResource } from "@boost/types";
import { deleteResource } from "app/actions/tenant/resources/deleteResource";
import { getResources } from "app/actions/tenant/resources/getResources";
import { Button } from "components/ui/button";
import { Plus } from "lucide-react";
import { ErrorCode } from "models/error/types";
import { isErr } from "models/error/utils";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ResourceCard } from "./resource-card";
import { ResourceFormDialog } from "./resource-form-dialog";

interface ResourcesListProps {
  tenantSlug: string;
}

/**
 * List component that displays all tenant resources with create/edit/delete functionality.
 */
export function ResourcesList({ tenantSlug }: ResourcesListProps) {
  const [resources, setResources] = useState<TenantResource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<TenantResource | null>(null);

  const loadResources = async (showLoading = false) => {
    if (showLoading) {
      setIsLoading(true);
    }
    const result = await getResources({ tenantSlug, includeArchived: false });

    if (isErr(result)) {
      toast.error(result.error.message || "Failed to load resources");
      setResources([]);
    } else {
      setResources(result.data.resources);
    }
    if (showLoading) {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadResources(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantSlug]);

  const handleCreate = () => {
    setEditingResource(null);
    setIsFormOpen(true);
  };

  const handleEdit = (resource: TenantResource) => {
    setEditingResource(resource);
    setIsFormOpen(true);
  };

  const handleDelete = async (resourceId: string) => {
    if (!confirm("Are you sure you want to delete this resource?")) {
      return;
    }

    // Optimistically remove the resource
    const resourceToDelete = resources.find((r) => r.id === resourceId);
    setResources((prev) => prev.filter((r) => r.id !== resourceId));

    const result = await deleteResource({ tenantSlug, resourceId });

    if (isErr(result)) {
      // Revert optimistic update on error
      if (resourceToDelete) {
        setResources((prev) =>
          [...prev, resourceToDelete].sort(
            (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          )
        );
      }
      if (result.error.code === ErrorCode.UNAUTHORIZED) {
        toast.error("You don't have permission to delete resources");
      } else {
        toast.error(result.error.message || "Failed to delete resource");
      }
    } else {
      toast.success("Resource deleted successfully");
      // Silently refresh in background to ensure consistency
      void loadResources(false);
    }
  };

  const handleFormSuccess = (updatedResource: TenantResource) => {
    // Optimistically update the resource
    if (editingResource) {
      // Update existing resource
      setResources((prev) => prev.map((r) => (r.id === updatedResource.id ? updatedResource : r)));
    } else {
      // Add new resource
      setResources((prev) => [updatedResource, ...prev]);
    }
    setIsFormOpen(false);
    setEditingResource(null);

    // Silently refresh in background to ensure consistency
    void loadResources(false);
  };

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Loading resources...</div>;
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Resources</h2>
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Add Resource
        </Button>
      </div>

      {resources.length === 0 ? (
        <div className="text-center py-12 border rounded-lg">
          <p className="text-muted-foreground mb-4">No resources yet</p>
          <Button onClick={handleCreate} variant="outline">
            <Plus className="h-4 w-4 mr-2" />
            Create Your First Resource
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {resources.map((resource) => (
            <ResourceCard
              key={resource.id}
              resource={resource}
              tenantSlug={tenantSlug}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <ResourceFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        tenantSlug={tenantSlug}
        resource={editingResource}
        onSuccess={handleFormSuccess}
      />
    </>
  );
}

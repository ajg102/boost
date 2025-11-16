"use client";

import { TenantFormSubmissionStatus } from "@boost/db";
import { createBoardStatus } from "app/actions/board/createBoardStatus";
import { removeBoardStatus } from "app/actions/board/removeBoardStatus";
import { updateBoardStatus } from "app/actions/board/updateBoardStatus";
import { updateBoardStatusOrder } from "app/actions/board/updateBoardStatusOrder";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Card, CardContent } from "components/ui/card";
import { Input } from "components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { Separator } from "components/ui/separator";
import { motion, Reorder } from "framer-motion";
import { getStatusColors, statusColors } from "lib/status-colors";
import { Check, Edit, GripVertical, Plus, Trash2, X } from "lucide-react";
import { isErr } from "models/error/utils";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { useDashboardSettings } from "./dashboard-settings-context";

interface BoardStatusesSettingsProps {
  tenantSlug: string;
}

const AVAILABLE_COLORS = Object.keys(statusColors);

/**
 * Client component that displays and manages board statuses settings.
 */
export function BoardStatusesSettings({ tenantSlug }: BoardStatusesSettingsProps) {
  const { dashboardSettings } = useDashboardSettings();
  const initialStatuses = dashboardSettings.statuses;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [removingStatusId, setRemovingStatusId] = useState<string | null>(null);
  const [editingStatusId, setEditingStatusId] = useState<string | null>(null);
  const [editingValues, setEditingValues] = useState<{
    label: string;
    description: string;
    base_color: string;
  } | null>(null);
  const [statuses, setStatuses] = useState(initialStatuses);

  // Sync statuses when dashboard settings change
  useEffect(() => {
    setStatuses(initialStatuses);
  }, [initialStatuses]);

  // Form state for adding new status
  const [newLabel, setNewLabel] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newColor, setNewColor] = useState<string>("gray");

  const handleAddStatus = () => {
    if (!newLabel.trim()) {
      return;
    }

    startTransition(async () => {
      const result = await createBoardStatus({
        tenantSlug,
        label: newLabel,
        description: newDescription || null,
        base_color: newColor,
      });

      if (isErr(result)) {
        toast.error(result.error.message, {
          description: result.error.correlationId
            ? `Request ID: ${result.error.correlationId}`
            : undefined,
          dismissible: true,
        });
        return;
      }

      toast.success("Status created successfully", {
        description: `"${result.data.label}" has been added`,
      });

      // Clear form
      setNewLabel("");
      setNewDescription("");
      setNewColor("gray");

      // Refresh to update the status list
      router.refresh();
    });
  };

  const handleEditStatus = (status: TenantFormSubmissionStatus) => {
    // If clicking edit on another row while editing, discard current edits
    if (editingStatusId !== null && editingStatusId !== status.id) {
      // Discard current edits and start editing the new row
      setEditingStatusId(status.id);
      setEditingValues({
        label: status.label,
        description: status.description || "",
        base_color: status.base_color,
      });
    } else {
      // Start editing this row
      setEditingStatusId(status.id);
      setEditingValues({
        label: status.label,
        description: status.description || "",
        base_color: status.base_color,
      });
    }
  };

  const handleCancelEdit = () => {
    setEditingStatusId(null);
    setEditingValues(null);
  };

  const handleSaveEdit = () => {
    if (!editingStatusId || !editingValues) {
      return;
    }

    if (!editingValues.label.trim()) {
      toast.error("Label is required");
      return;
    }

    startTransition(async () => {
      const result = await updateBoardStatus({
        tenantSlug,
        statusId: editingStatusId,
        label: editingValues.label,
        description: editingValues.description || null,
        base_color: editingValues.base_color,
      });

      if (isErr(result)) {
        toast.error(result.error.message, {
          description: result.error.correlationId
            ? `Request ID: ${result.error.correlationId}`
            : undefined,
          dismissible: true,
        });
        return;
      }

      toast.success("Status updated successfully", {
        description: `"${result.data.label}" has been updated`,
      });

      setEditingStatusId(null);
      setEditingValues(null);

      // Refresh to update the status list
      router.refresh();
    });
  };

  const handleReorder = (newOrder: typeof statuses) => {
    setStatuses(newOrder);

    // Calculate new sort orders based on the new order
    const statusOrders = newOrder.map((status, index) => ({
      statusId: status.id,
      sort_order: (index + 1) * 100, // Use increments of 100 for easier reordering
    }));

    startTransition(async () => {
      const result = await updateBoardStatusOrder({
        tenantSlug,
        statusOrders,
      });

      if (isErr(result)) {
        // Revert to original order on error
        setStatuses(initialStatuses);
        toast.error(result.error.message, {
          description: result.error.correlationId
            ? `Request ID: ${result.error.correlationId}`
            : undefined,
          dismissible: true,
        });
        return;
      }

      // Refresh to get the updated order from the server
      router.refresh();
    });
  };

  const handleRemoveStatus = (statusId: string, statusLabel: string) => {
    if (!confirm(`Are you sure you want to remove the status "${statusLabel}"?`)) {
      return;
    }

    setRemovingStatusId(statusId);
    startTransition(async () => {
      const result = await removeBoardStatus({
        tenantSlug,
        statusId,
      });

      if (isErr(result)) {
        toast.error(result.error.message, {
          description: result.error.correlationId
            ? `Request ID: ${result.error.correlationId}`
            : undefined,
          dismissible: true,
        });
        setRemovingStatusId(null);
        return;
      }

      toast.success("Status removed successfully", {
        description: `"${statusLabel}" has been removed`,
      });

      setRemovingStatusId(null);

      // Refresh to update the status list
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Board Statuses</h3>
        <p className="text-sm text-muted-foreground">
          Manage the statuses used in your board view. Statuses are displayed as columns in the
          board.
        </p>
      </div>

      {/* Add New Status Section */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium mb-3">Add New Status</h4>
            </div>
            <div className="flex items-end gap-4">
              <div className="flex-1">
                <label className="text-xs text-muted-foreground mb-1 block">Label</label>
                <Input
                  placeholder="Enter status label"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                />
              </div>
              <div className="flex-1">
                <label className="text-xs text-muted-foreground mb-1 block">Description</label>
                <Input
                  placeholder="Enter description (optional)"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                />
              </div>
              <div className="w-40">
                <label className="text-xs text-muted-foreground mb-1 block">Color</label>
                <Select value={newColor} onValueChange={setNewColor}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AVAILABLE_COLORS.map((color) => {
                      const colors = getStatusColors(color);
                      // Extract background color class (first class in badge string)
                      const bgClass = colors.badge.split(" ")[0];
                      return (
                        <SelectItem key={color} value={color}>
                          <div className="flex items-center gap-2">
                            <div className={`w-4 h-4 rounded border ${bgClass}`} />
                            <span className="capitalize">{color}</span>
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleAddStatus} disabled={!newLabel.trim() || isPending}>
                <Plus className="h-4 w-4 mr-2" />
                {isPending ? "Adding..." : "Add"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* Status List */}
      {statuses.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <p className="text-sm">No active statuses configured</p>
            <p className="text-xs mt-1">Add a status above to get started</p>
          </CardContent>
        </Card>
      ) : (
        <Reorder.Group axis="y" values={statuses} onReorder={handleReorder} className="space-y-2">
          {statuses.map((status) => {
            const colors = getStatusColors(status.base_color);
            const isEditing = editingStatusId === status.id;
            // Only use edit colors for the row being edited
            const borderColors =
              isEditing && editingValues ? getStatusColors(editingValues.base_color) : colors;

            return (
              <Reorder.Item
                key={status.id}
                value={status}
                dragListener={!isEditing && !isPending}
                className={isEditing ? "" : "cursor-grab active:cursor-grabbing"}
              >
                <Card className={`${borderColors.border} border-l-4`}>
                  <CardContent>
                    {isEditing && editingValues ? (
                      <div className="space-y-4">
                        <div className="flex items-end gap-4">
                          <div className="flex-1">
                            <label className="text-xs text-muted-foreground mb-1 block">
                              Label
                            </label>
                            <Input
                              placeholder="Enter status label"
                              value={editingValues.label}
                              onChange={(e) =>
                                setEditingValues({ ...editingValues, label: e.target.value })
                              }
                            />
                          </div>
                          <div className="flex-1">
                            <label className="text-xs text-muted-foreground mb-1 block">
                              Description
                            </label>
                            <Input
                              placeholder="Enter description (optional)"
                              value={editingValues.description}
                              onChange={(e) =>
                                setEditingValues({ ...editingValues, description: e.target.value })
                              }
                            />
                          </div>
                          <div className="w-40">
                            <label className="text-xs text-muted-foreground mb-1 block">
                              Color
                            </label>
                            <Select
                              value={editingValues.base_color}
                              onValueChange={(value) =>
                                setEditingValues({ ...editingValues, base_color: value })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {AVAILABLE_COLORS.map((color) => {
                                  const colorStyles = getStatusColors(color);
                                  const bgClass = colorStyles.badge.split(" ")[0];
                                  return (
                                    <SelectItem key={color} value={color}>
                                      <div className="flex items-center gap-2">
                                        <div className={`w-4 h-4 rounded border ${bgClass}`} />
                                        <span className="capitalize">{color}</span>
                                      </div>
                                    </SelectItem>
                                  );
                                })}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={handleCancelEdit}
                              aria-label="Cancel edit"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={handleSaveEdit}
                              disabled={!editingValues.label.trim() || isPending}
                              aria-label="Save changes"
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          {!isEditing && (
                            <motion.div
                              className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground shrink-0"
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                            >
                              <GripVertical className="h-5 w-5" />
                            </motion.div>
                          )}
                          <Badge className={`${colors.badge} shrink-0`}>{status.label}</Badge>
                          {status.description && (
                            <span className="text-sm text-muted-foreground truncate">
                              {status.description}
                            </span>
                          )}
                          {status.is_terminal && (
                            <Badge variant="outline" className="text-xs shrink-0">
                              Terminal
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleEditStatus(status)}
                            disabled={isPending || removingStatusId === status.id}
                            aria-label="Edit status"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => handleRemoveStatus(status.id, status.label)}
                            disabled={isPending || removingStatusId === status.id || isEditing}
                            aria-label="Remove status"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </Reorder.Item>
            );
          })}
        </Reorder.Group>
      )}
    </div>
  );
}

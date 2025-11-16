"use client";

import { getBoardStatuses } from "app/actions/board/getBoardStatuses";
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
import { Skeleton } from "components/ui/skeleton";
import { Edit, Plus, Trash2 } from "lucide-react";
import { isErr } from "models/error/utils";
import { useEffect, useState } from "react";
import { getStatusColors, statusColors } from "services/submissions/status-colors";

interface TenantFormSubmissionStatus {
  id: string;
  tenant_id: string;
  status: string;
  label: string;
  description: string | null;
  sort_order: number;
  base_color: string;
  is_active: boolean;
  is_terminal: boolean;
  created_at: Date;
  updated_at: Date;
  archived_at: Date | null;
}

interface BoardStatusesSettingsProps {
  tenantSlug: string;
}

const AVAILABLE_COLORS = Object.keys(statusColors);

/**
 * Client component that displays and manages board statuses settings.
 */
export function BoardStatusesSettings({ tenantSlug }: BoardStatusesSettingsProps) {
  const [statuses, setStatuses] = useState<TenantFormSubmissionStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form state for adding new status
  const [newLabel, setNewLabel] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newColor, setNewColor] = useState<string>("gray");

  useEffect(() => {
    async function fetchStatuses() {
      try {
        setLoading(true);
        setError(null);
        const result = await getBoardStatuses({ tenantSlug });
        if (isErr(result)) {
          setError(result.error.message || "Failed to load board statuses");
          setStatuses([]);
        } else {
          setStatuses(result.data);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load board statuses");
        setStatuses([]);
      } finally {
        setLoading(false);
      }
    }

    if (tenantSlug) {
      fetchStatuses();
    }
  }, [tenantSlug]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-sm text-destructive">{error}</p>
        </CardContent>
      </Card>
    );
  }

  const handleAddStatus = () => {
    // TODO: Implement add status functionality
    console.log("Add status:", { label: newLabel, description: newDescription, color: newColor });
  };

  const handleEditStatus = (statusId: string) => {
    // TODO: Implement edit status functionality
    console.log("Edit status:", statusId);
  };

  const handleRemoveStatus = (statusId: string) => {
    // TODO: Implement remove status functionality
    console.log("Remove status:", statusId);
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
              <Button onClick={handleAddStatus} disabled={!newLabel.trim()}>
                <Plus className="h-4 w-4 mr-2" />
                Add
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
        <div className="space-y-2">
          {statuses.map((status) => {
            const colors = getStatusColors(status.base_color);
            return (
              <Card key={status.id} className={`${colors.border} border-l-4`}>
                <CardContent>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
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
                        onClick={() => handleEditStatus(status.id)}
                        aria-label="Edit status"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => handleRemoveStatus(status.id)}
                        aria-label="Remove status"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

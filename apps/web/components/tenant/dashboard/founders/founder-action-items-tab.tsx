"use client";

import type { FounderActionItem, JourneyTodo } from "@boost/types";
import { getFounderActionItems } from "app/actions/founders/getFounderActionItems";
import { getProposedActionItems } from "app/actions/founders/getProposedActionItems";
import { updateFounderActionItem } from "app/actions/founders/updateFounderActionItem";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";
import { CheckCircle2, Circle, Clock, Plus, XCircle } from "lucide-react";
import { isErr } from "models/error/utils";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FounderActionItemForm } from "./founder-action-item-form";
import { ProposedActionItemsList } from "./proposed-action-items-list";

interface FounderActionItemsTabProps {
  founderProfileId: string;
  userId: string;
  tenantSlug: string;
}

export function FounderActionItemsTab({
  founderProfileId,
  userId,
  tenantSlug,
}: FounderActionItemsTabProps) {
  const [actionItems, setActionItems] = useState<FounderActionItem[]>([]);
  const [proposedTodos, setProposedTodos] = useState<JourneyTodo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FounderActionItem | null>(null);

  const loadData = async (showLoading = false) => {
    if (showLoading) {
      setIsLoading(true);
    }
    const [actionItemsResult, todosResult] = await Promise.all([
      getFounderActionItems({
        tenantSlug,
        founderProfileId,
      }),
      getProposedActionItems({
        tenantSlug,
        userId,
      }),
    ]);

    if (isErr(actionItemsResult)) {
      toast.error(actionItemsResult.error.message || "Failed to load action items");
    } else {
      setActionItems(actionItemsResult.data.actionItems);
    }

    if (isErr(todosResult)) {
      toast.error(todosResult.error.message || "Failed to load proposed todos");
    } else {
      setProposedTodos(todosResult.data.todos);
    }

    if (showLoading) {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData(true);
  }, [tenantSlug, founderProfileId, userId]);

  const handleStatusChange = async (item: FounderActionItem, newStatus: string) => {
    // Optimistic update
    setActionItems((prev) =>
      prev.map((ai) =>
        ai.id === item.id
          ? {
              ...ai,
              status: newStatus,
              completed_at: newStatus === "completed" ? new Date() : null,
            }
          : ai
      )
    );

    const result = await updateFounderActionItem({
      tenantSlug,
      actionItemId: item.id,
      updates: {
        status: newStatus,
      },
    });

    if (isErr(result)) {
      // Revert on error
      setActionItems((prev) => prev.map((ai) => (ai.id === item.id ? item : ai)));
      toast.error(result.error.message || "Failed to update status");
      return;
    }

    toast.success("Status updated");
    // Silently refresh in background
    void loadData(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case "in_progress":
        return <Clock className="h-4 w-4 text-blue-600" />;
      case "cancelled":
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Circle className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      completed: "default",
      in_progress: "secondary",
      pending: "outline",
      cancelled: "destructive",
    };

    return (
      <Badge variant={variants[status] || "outline"}>
        {status.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
      </Badge>
    );
  };

  const getPriorityBadge = (priority: number) => {
    const labels = ["Normal", "High", "Urgent"];
    const colors = ["secondary", "default", "destructive"] as const;
    return <Badge variant={colors[priority] || "secondary"}>{labels[priority] || "Normal"}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Action Items</h2>
          <p className="text-sm text-muted-foreground">
            Manage action items and promote todos from journey sessions
          </p>
        </div>
        <Button onClick={() => setIsAddDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Action Item
        </Button>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Active Action Items</CardTitle>
            </CardHeader>
            <CardContent>
              {actionItems.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No action items found. Create one to get started.
                </p>
              ) : (
                <div className="space-y-3">
                  {actionItems.map((item) => (
                    <Card key={item.id}>
                      <CardContent className="pt-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              {getStatusIcon(item.status)}
                              <h4 className="font-medium">{item.title}</h4>
                              {getStatusBadge(item.status)}
                              {getPriorityBadge(item.priority)}
                            </div>
                            {item.description && (
                              <p className="text-sm text-muted-foreground">{item.description}</p>
                            )}
                            {item.due_at && (
                              <p className="text-xs text-muted-foreground">
                                Due: {new Date(item.due_at).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                          <div className="flex gap-2 shrink-0">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setEditingItem(item)}
                            >
                              Edit
                            </Button>
                            {item.status !== "completed" && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleStatusChange(item, "completed")}
                              >
                                Complete
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Proposed from Journeys</CardTitle>
              <p className="text-sm text-muted-foreground">
                Journey todos that can be promoted to active action items
              </p>
            </CardHeader>
            <CardContent>
              <ProposedActionItemsList
                todos={proposedTodos}
                tenantSlug={tenantSlug}
                founderProfileId={founderProfileId}
                userId={userId}
                onPromoted={(newActionItem) => {
                  // Optimistically add new action item and remove from proposed list
                  if (newActionItem) {
                    setActionItems((prev) => [newActionItem, ...prev]);
                    // Remove the promoted todo from proposed list
                    const promotedTodoId = (newActionItem.metadata_json as any)
                      ?.promoted_from_journey_todo_id;
                    if (promotedTodoId) {
                      setProposedTodos((prev) => prev.filter((todo) => todo.id !== promotedTodoId));
                    }
                  }
                  // Silently refresh in background to ensure consistency
                  void loadData(false);
                }}
                onRejected={(rejectedTodoId) => {
                  // Optimistically remove from proposed list
                  setProposedTodos((prev) => prev.filter((todo) => todo.id !== rejectedTodoId));
                  // Silently refresh in background
                  void loadData(false);
                }}
              />
            </CardContent>
          </Card>
        </>
      )}

      <FounderActionItemForm
        open={isAddDialogOpen || editingItem !== null}
        onOpenChange={(open) => {
          if (!open) {
            setIsAddDialogOpen(false);
            setEditingItem(null);
          }
        }}
        tenantSlug={tenantSlug}
        founderProfileId={founderProfileId}
        actionItem={editingItem}
        onSuccess={(updatedActionItem) => {
          if (updatedActionItem) {
            if (editingItem) {
              // Update existing item
              setActionItems((prev) =>
                prev.map((ai) => (ai.id === editingItem.id ? updatedActionItem : ai))
              );
            } else {
              // Add new item
              setActionItems((prev) => [updatedActionItem, ...prev]);
            }
          } else {
            // Fallback: refresh silently
            void loadData(false);
          }
          setIsAddDialogOpen(false);
          setEditingItem(null);
        }}
      />
    </div>
  );
}

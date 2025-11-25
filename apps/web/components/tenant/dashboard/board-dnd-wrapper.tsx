"use client";

import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { updateSubmissionStatus } from "app/actions/submissions/updateSubmissionStatus";
import { BoardCards } from "components/tenant/dashboard/board-cards";
import { Badge } from "components/ui/badge";
import { Card, CardContent, CardHeader } from "components/ui/card";
import { formatDistanceToNow } from "date-fns";
import { getStatusColors } from "lib/status-colors";
import { cn } from "lib/utils";
import { isErr } from "models/error/utils";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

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

interface FormSubmissionWithDetails {
  form_submission_id: string;
  tenant_id: string;
  form_id: string;
  user_id: string;
  created_at: Date;
  status: string;
  performed_by_user_id: string;
  form_submission_status_performed_at: Date;
  form_submission_status_valid_from: Date;
  form_submission_status_valid_to: Date | null;
  user_name: string | null;
  user_email: string | null;
  form_title: string | null;
  form_slug: string | null;
}

interface BoardDndWrapperProps {
  tenantId: string;
  tenantStatuses: TenantFormSubmissionStatus[];
  initialSubmissionsByStatus: Map<string, FormSubmissionWithDetails[]>;
  staleSubmissionIds: Set<string>;
}

/**
 * Droppable column wrapper component
 */
function DroppableColumn({ id, children }: { id: string; children: React.ReactNode }) {
  const { setNodeRef } = useDroppable({
    id,
  });

  return (
    <div ref={setNodeRef} className="rounded-lg">
      {children}
    </div>
  );
}

/**
 * Client component that wraps the board with drag and drop functionality.
 * Handles dragging cards between columns and updating their status.
 */
export function BoardDndWrapper({
  tenantId,
  tenantStatuses,
  initialSubmissionsByStatus,
  staleSubmissionIds,
}: BoardDndWrapperProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [submissionsByStatus, setSubmissionsByStatus] = useState(initialSubmissionsByStatus);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overColumnId, setOverColumnId] = useState<string | null>(null);

  // Configure sensors for drag detection
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // Require 8px of movement before drag starts
      },
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { over } = event;
    if (!over) {
      setOverColumnId(null);
      return;
    }

    const overId = over.id as string;

    // Check if over.id is a status (column ID)
    const statusExists = tenantStatuses.some((s) => s.status === overId);
    if (statusExists) {
      setOverColumnId(overId);
    } else {
      // over.id is a submission ID, find which column it belongs to
      for (const [status] of submissionsByStatus.entries()) {
        const submissions = submissionsByStatus.get(status) || [];
        if (submissions.some((s) => s.form_submission_id === overId)) {
          setOverColumnId(status);
          break;
        }
      }
    }
  };

  const handleDragCancel = () => {
    setActiveId(null);
    setOverColumnId(null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    setOverColumnId(null);

    if (!over) {
      return;
    }

    const submissionId = active.id as string;
    const overId = over.id as string;

    // Find the current submission and its status
    let currentSubmission: FormSubmissionWithDetails | undefined;
    let currentStatus: string | undefined;

    for (const [status, submissions] of submissionsByStatus.entries()) {
      const submission = submissions.find((s) => s.form_submission_id === submissionId);
      if (submission) {
        currentSubmission = submission;
        currentStatus = status;
        break;
      }
    }

    if (!currentSubmission || !currentStatus) {
      return;
    }

    // Determine the target status
    // If over.id is a status (column), use it directly
    // If over.id is a submission ID, find which column that submission belongs to
    let newStatus: string | undefined;

    // Check if over.id is a status (column ID)
    const statusExists = tenantStatuses.some((s) => s.status === overId);
    if (statusExists) {
      newStatus = overId;
    } else {
      // over.id is a submission ID, find which column it belongs to
      for (const [status, submissions] of submissionsByStatus.entries()) {
        if (submissions.some((s) => s.form_submission_id === overId)) {
          newStatus = status;
          break;
        }
      }
    }

    // If we couldn't determine the target status, abort
    if (!newStatus) {
      return;
    }

    // Validate that the target status exists
    const targetStatusExists = tenantStatuses.some((s) => s.status === newStatus);
    if (!targetStatusExists) {
      toast.error("Invalid status", {
        description: "The target status does not exist",
      });
      return;
    }

    // Optimistically update the UI
    const newSubmissionsByStatus = new Map(submissionsByStatus);

    if (currentStatus === newStatus) {
      // Reordering within the same column
      const column = newSubmissionsByStatus.get(currentStatus) || [];
      const oldIndex = column.findIndex((s) => s.form_submission_id === submissionId);

      // Find the new index based on where it was dropped
      let newIndex: number;
      if (overId === currentStatus) {
        // Dropped on the column itself (empty area), move to end
        newIndex = column.length - 1;
      } else {
        // Dropped on another card, find its index
        const overIndex = column.findIndex((s) => s.form_submission_id === overId);
        newIndex = overIndex >= 0 ? overIndex : column.length - 1;
      }

      // Only reorder if the position actually changed
      if (oldIndex !== newIndex && oldIndex >= 0) {
        const reorderedColumn = arrayMove(column, oldIndex, newIndex);
        newSubmissionsByStatus.set(currentStatus, reorderedColumn);
        setSubmissionsByStatus(newSubmissionsByStatus);
        // No API call needed for reordering within the same column
        // The order will reset on page refresh, which is fine for now
      }
    } else {
      // Moving between columns
      // Remove from old column
      const oldColumn = newSubmissionsByStatus.get(currentStatus) || [];
      newSubmissionsByStatus.set(
        currentStatus,
        oldColumn.filter((s) => s.form_submission_id !== submissionId)
      );

      // Add to new column
      const newColumn = newSubmissionsByStatus.get(newStatus) || [];
      const updatedSubmission = { ...currentSubmission, status: newStatus };

      // If dropped on a specific card, insert at that position, otherwise append
      let insertIndex = newColumn.length;
      if (overId !== newStatus) {
        const overIndex = newColumn.findIndex((s) => s.form_submission_id === overId);
        if (overIndex >= 0) {
          insertIndex = overIndex;
        }
      }

      const updatedColumn = [
        ...newColumn.slice(0, insertIndex),
        updatedSubmission,
        ...newColumn.slice(insertIndex),
      ];
      newSubmissionsByStatus.set(newStatus, updatedColumn);

      setSubmissionsByStatus(newSubmissionsByStatus);

      // Update status in database
      startTransition(async () => {
        const result = await updateSubmissionStatus({
          tenantId,
          formSubmissionId: submissionId,
          status: newStatus,
        });

        if (isErr(result)) {
          // Revert optimistic update on error
          setSubmissionsByStatus(submissionsByStatus);
          toast.error(result.error.message, {
            description: result.error.correlationId
              ? `Request ID: ${result.error.correlationId}`
              : undefined,
            dismissible: true,
          });
          return;
        }

        toast.success("Status updated", {
          description: `Submission moved to ${
            tenantStatuses.find((s) => s.status === newStatus)?.label || newStatus
          }`,
        });

        // Refresh to get the latest data
        router.refresh();
      });
    }
  };

  // Get the active submission for drag overlay
  const getActiveSubmission = (): FormSubmissionWithDetails | undefined => {
    if (!activeId) return undefined;

    for (const submissions of submissionsByStatus.values()) {
      const submission = submissions.find((s) => s.form_submission_id === activeId);
      if (submission) return submission;
    }
    return undefined;
  };

  const activeSubmission = getActiveSubmission();

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="flex gap-4 overflow-x-auto overflow-y-hidden flex-1 min-h-0 overscroll-x-contain pb-4">
        {tenantStatuses.map((status) => {
          const submissions = submissionsByStatus.get(status.status) || [];
          const colors = getStatusColors(status.base_color);
          const submissionIds = submissions.map((s) => s.form_submission_id);

          return (
            <DroppableColumn key={status.id} id={status.status}>
              <div className="shrink-0 w-80 flex flex-col h-full">
                <Card className="h-full flex flex-col overflow-hidden gap-0 pb-0 pt-0">
                  <CardHeader
                    className={`pb-0 shrink-0 sticky top-0 z-10 ${colors.bg} ${colors.border} border-b p-4`}
                  >
                    <div className="flex items-center justify-between">
                      <Badge
                        variant="secondary"
                        className={`text-sm font-semibold ${colors.badge}`}
                      >
                        {status.label}
                      </Badge>
                      <Badge variant="secondary" className={`text-xs ${colors.badge}`}>
                        {submissions.length}
                      </Badge>
                    </div>
                    {status.description && (
                      <p className="text-xs text-muted-foreground mt-1">{status.description}</p>
                    )}
                  </CardHeader>
                  <CardContent
                    className={cn(
                      "flex-1 overflow-y-auto space-y-1.5 min-h-0 px-4 pt-0 transition-all duration-200",
                      overColumnId === status.status &&
                        "bg-primary/10 dark:bg-primary/20 ring-2 ring-primary/30 ring-inset rounded-lg"
                    )}
                  >
                    {submissions.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground min-h-[100px] flex items-center justify-center">
                        <p className="text-xs">No submissions</p>
                      </div>
                    ) : (
                      <SortableContext items={submissionIds} strategy={verticalListSortingStrategy}>
                        <BoardCards
                          submissions={submissions}
                          tenantId={tenantId}
                          staleSubmissionIds={staleSubmissionIds}
                          status={status.status}
                        />
                      </SortableContext>
                    )}
                  </CardContent>
                </Card>
              </div>
            </DroppableColumn>
          );
        })}
      </div>
      <DragOverlay>
        {activeSubmission ? (
          <Card className="w-80 opacity-95 shadow-2xl border-l-4 border-l-primary/60">
            <CardContent className="p-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-foreground line-clamp-2">
                      {activeSubmission.user_name || "Anonymous User"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      {activeSubmission.user_email}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-2 border-t border-border/50">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground font-medium">Last Updated</span>
                    <span className="text-foreground/70 font-mono">
                      {formatDistanceToNow(
                        new Date(activeSubmission.form_submission_status_valid_from),
                        {
                          addSuffix: true,
                        }
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground font-medium">Created</span>
                    <span className="text-foreground/70 font-mono">
                      {formatDistanceToNow(new Date(activeSubmission.created_at), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { SubmissionSheet } from "components/tenant/dashboard/submission-sheet";
import { Card, CardContent } from "components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "components/ui/tooltip";
import { formatDistanceToNow } from "date-fns";
import { cn } from "lib/utils";
import { AlertTriangle } from "lucide-react";
import { useState } from "react";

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

interface BoardCardsProps {
  submissions: FormSubmissionWithDetails[];
  tenantId: string;
  staleSubmissionIds: Set<string>;
  status?: string;
}

interface BoardCardProps {
  submission: FormSubmissionWithDetails;
  tenantId: string;
  staleSubmissionIds: Set<string>;
  onCardClick: (submissionId: string) => void;
}

/**
 * Individual draggable card component
 */
function BoardCard({ submission, tenantId, staleSubmissionIds, onCardClick }: BoardCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: submission.form_submission_id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  const isStale = staleSubmissionIds.has(submission.form_submission_id);

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <button
        type="button"
        onClick={() => onCardClick(submission.form_submission_id)}
        className={cn(
          "w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-lg cursor-grab active:cursor-grabbing"
        )}
        aria-label={`View submission details for ${submission.user_name || submission.user_id}`}
      >
        <Card
          className={cn(
            "hover:shadow-lg transition-all duration-200 border-l-4",
            isStale && "border-l-amber-500 bg-amber-50/50 dark:bg-amber-950/20",
            !isStale && "border-l-primary/30 hover:border-l-primary/60"
          )}
        >
          <CardContent className="p-3">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-foreground line-clamp-2">
                    {submission.user_name || "Anonymous User"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">
                    {submission.user_email}
                  </p>
                </div>
                {isStale && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div
                        className="shrink-0"
                        onPointerDown={(e) => {
                          // Stop drag from starting when clicking on the tooltip
                          e.stopPropagation();
                        }}
                      >
                        <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-500" />
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>This founder hasn't received a status update in 2 weeks</p>
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>

              <div className="flex flex-col gap-1.5 pt-1.5 border-t border-border/50">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground font-medium">Last Updated</span>
                  <span className="text-foreground/70 font-mono">
                    {formatDistanceToNow(new Date(submission.form_submission_status_valid_from), {
                      addSuffix: true,
                    })}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground font-medium">Created</span>
                  <span className="text-foreground/70 font-mono">
                    {formatDistanceToNow(new Date(submission.created_at), {
                      addSuffix: true,
                    })}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </button>
    </div>
  );
}

/**
 * Client component that renders submission cards and manages Sheet state.
 *
 * @param submissions - Array of form submissions to display
 * @param tenantId - The tenant ID
 * @param staleSubmissionIds - Set of submission IDs that are stale (no status update in 2+ weeks)
 * @param status - The status of the column (for drag and drop)
 */
export function BoardCards({ submissions, tenantId, staleSubmissionIds, status }: BoardCardsProps) {
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const handleCardClick = (submissionId: string) => {
    setSelectedSubmissionId(submissionId);
    setSheetOpen(true);
  };

  const handleSheetOpenChange = (open: boolean) => {
    setSheetOpen(open);
    if (!open) {
      // Clear selected submission ID when sheet closes
      setSelectedSubmissionId(null);
    }
  };

  return (
    <>
      <div className={cn(submissions.length > 0 && "mt-4 mb-4 space-y-1.5")}>
        {submissions.map((submission) => (
          <BoardCard
            key={submission.form_submission_id}
            submission={submission}
            tenantId={tenantId}
            staleSubmissionIds={staleSubmissionIds}
            onCardClick={handleCardClick}
          />
        ))}
      </div>
      <SubmissionSheet
        submissionId={selectedSubmissionId}
        tenantId={tenantId}
        open={sheetOpen}
        onOpenChange={handleSheetOpenChange}
      />
    </>
  );
}

"use client";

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
}

/**
 * Client component that renders submission cards and manages Sheet state.
 *
 * @param submissions - Array of form submissions to display
 * @param tenantId - The tenant ID
 * @param staleSubmissionIds - Set of submission IDs that are stale (no status update in 2+ weeks)
 */
export function BoardCards({ submissions, tenantId, staleSubmissionIds }: BoardCardsProps) {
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
      {submissions.map((submission, index) => (
        <button
          key={submission.form_submission_id}
          type="button"
          onClick={() => handleCardClick(submission.form_submission_id)}
          className={cn(
            "w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-lg",
            index === 0 && "mt-4",
            index === submissions.length - 1 && "mb-4"
          )}
          aria-label={`View submission details for ${submission.user_name || submission.user_id}`}
        >
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-3">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm line-clamp-2">
                      {submission.user_name || "Anonymous User"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">{submission.user_email}</p>
                  </div>
                  {staleSubmissionIds.has(submission.form_submission_id) && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="shrink-0 pointer-events-none">
                          <AlertTriangle className="h-4 w-4 text-amber-500" />
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>This founder hasn't received a status update in 2 weeks</p>
                      </TooltipContent>
                    </Tooltip>
                  )}
                </div>
                <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                  <div className="flex items-center justify-between">
                    <span>Last Updated:</span>
                    <span>
                      {formatDistanceToNow(new Date(submission.form_submission_status_valid_from), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Created:</span>
                    <span>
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
      ))}
      <SubmissionSheet
        submissionId={selectedSubmissionId}
        tenantId={tenantId}
        open={sheetOpen}
        onOpenChange={handleSheetOpenChange}
      />
    </>
  );
}

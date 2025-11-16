"use client";

import { useState } from "react";
import { Badge } from "components/ui/badge";
import { Card, CardContent } from "components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "components/ui/tooltip";
import { formatDistanceToNow } from "date-fns";
import { AlertTriangle } from "lucide-react";
import { cn } from "lib/utils";
import { SubmissionSheet } from "components/tenant/dashboard/submission-sheet";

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
export function BoardCards({
  submissions,
  tenantId,
  staleSubmissionIds,
}: BoardCardsProps) {
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const handleCardClick = (submissionId: string) => {
    setSelectedSubmissionId(submissionId);
    setSheetOpen(true);
  };

  return (
    <>
      {submissions.map((submission, index) => (
        <div
          key={submission.form_submission_id}
          onClick={() => handleCardClick(submission.form_submission_id)}
          className={cn(
            "block cursor-pointer",
            index === 0 && "mt-4",
            index === submissions.length - 1 && "mb-4"
          )}
        >
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-3">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm line-clamp-2">
                      {submission.form_title || "Untitled Form"}
                    </p>
                    {submission.user_name && (
                      <p className="text-xs text-muted-foreground mt-1">{submission.user_name}</p>
                    )}
                  </div>
                  {staleSubmissionIds.has(submission.form_submission_id) && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="shrink-0">
                          <AlertTriangle className="h-4 w-4 text-amber-500" />
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>This founder hasn't received a status update in 2 weeks</p>
                      </TooltipContent>
                    </Tooltip>
                  )}
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {formatDistanceToNow(new Date(submission.created_at), {
                      addSuffix: true,
                    })}
                  </span>
                  {submission.user_email && (
                    <span className="truncate max-w-[120px]">{submission.user_email}</span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ))}
      <SubmissionSheet
        submissionId={selectedSubmissionId}
        tenantId={tenantId}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
      />
    </>
  );
}


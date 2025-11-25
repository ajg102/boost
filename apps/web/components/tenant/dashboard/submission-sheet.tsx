"use client";

import {
  getSubmissionDetails,
  type SubmissionDetailsData,
} from "app/actions/submissions/getSubmissionDetails";
import { SubmissionDetailsContent } from "components/tenant/dashboard/submission-details-content";
import { Button } from "components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "components/ui/sheet";
import { Skeleton } from "components/ui/skeleton";
import { X } from "lucide-react";
import { isErr } from "models/error/utils";
import { useEffect, useRef, useState } from "react";

interface SubmissionSheetProps {
  submissionId: string | null;
  tenantId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * A Sheet component that displays submission details, fetching data only when opened.
 *
 * @param submissionId - The submission/journey session ID to fetch details for
 * @param tenantId - The tenant ID
 * @param open - Whether the sheet is open
 * @param onOpenChange - Callback when sheet open state changes
 */
export function SubmissionSheet({
  submissionId,
  tenantId,
  open,
  onOpenChange,
}: SubmissionSheetProps) {
  const [data, setData] = useState<SubmissionDetailsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const previousSubmissionIdRef = useRef<string | null>(null);

  useEffect(() => {
    // Fetch data when:
    // 1. Sheet is open
    // 2. submissionId exists
    // 3. Either we don't have data yet OR the submissionId has changed
    if (open && submissionId) {
      const submissionIdChanged = previousSubmissionIdRef.current !== submissionId;

      if (!data || submissionIdChanged) {
        setLoading(true);
        setError(null);
        previousSubmissionIdRef.current = submissionId;

        getSubmissionDetails({ tenantId, submissionId })
          .then((result) => {
            if (isErr(result)) {
              setError(result.error.message || "Failed to load submission details");
              setData(null);
            } else {
              setData(result.data);
              setError(null);
            }
          })
          .catch((err) => {
            setError(err instanceof Error ? err.message : "Failed to load submission details");
            setData(null);
          })
          .finally(() => {
            setLoading(false);
          });
      }
    }
  }, [open, submissionId, tenantId, data]);

  // Reset data when sheet closes
  useEffect(() => {
    if (!open) {
      previousSubmissionIdRef.current = null;
      // Optionally clear data when closed to refetch on next open
      // setData(null);
    }
  }, [open]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-4xl flex flex-col p-0">
        <SheetHeader className="sticky top-0 z-10 bg-background border-b pb-4 px-6 pt-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <SheetTitle>Submission Details</SheetTitle>
              <SheetDescription>View complete details for this submission</SheetDescription>
            </div>
            <SheetClose asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0"
                aria-label="Close submission details"
              >
                <X className="h-4 w-4" />
              </Button>
            </SheetClose>
          </div>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {loading && (
            <div className="space-y-6">
              <Skeleton className="h-32 w-full rounded-lg bg-gray-400" />
              <Skeleton className="h-64 w-full rounded-lg bg-gray-400" />
              <Skeleton className="h-48 w-full rounded-lg bg-gray-400" />
            </div>
          )}
          {error && (
            <div className="text-center py-8">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
          {!loading && !error && data && submissionId && (
            <SubmissionDetailsContent data={data} submissionId={submissionId} tenantId={tenantId} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

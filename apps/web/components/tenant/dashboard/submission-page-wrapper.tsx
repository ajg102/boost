"use client";

import type { SubmissionDetailsData } from "app/actions/submissions/getSubmissionDetails";
import { SubmissionDetailsContent } from "components/tenant/dashboard/submission-details-content";
import { StickyHeader, StickyHeaderTitle } from "components/tenant/sticky-header";
import { useEffect, useRef } from "react";

interface SubmissionPageWrapperProps {
  data: SubmissionDetailsData;
  submissionId: string;
  tenantId: string;
}

/**
 * Client wrapper component that finds the scrollable parent container
 * and passes its ref to StickyHeader for scroll tracking.
 */
export function SubmissionPageWrapper({
  data,
  submissionId,
  tenantId,
}: SubmissionPageWrapperProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Find the scrollable parent container (TenantSidebarContent)
    if (wrapperRef.current) {
      let parent = wrapperRef.current.parentElement;
      while (parent) {
        const style = window.getComputedStyle(parent);
        if (style.overflowY === "auto" || style.overflowY === "scroll") {
          scrollContainerRef.current = parent as HTMLDivElement;
          break;
        }
        parent = parent.parentElement;
      }
    }
  }, []);

  return (
    <div ref={wrapperRef}>
      <StickyHeader
        backButton={true}
        showScrollToTop={true}
        contentContainerRef={scrollContainerRef}
      >
        <StickyHeaderTitle>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Submission Details</h1>
            <p className="text-sm text-muted-foreground">
              View complete details for this submission
            </p>
          </div>
        </StickyHeaderTitle>
      </StickyHeader>
      <div className="px-4 py-8">
        <SubmissionDetailsContent data={data} submissionId={submissionId} tenantId={tenantId} />
      </div>
    </div>
  );
}

"use client";

import { Suspense } from "react";
import { BoardHeader } from "components/tenant/dashboard/board-header";

interface BoardHeaderWrapperProps {
  staleSubmissionIds?: string[];
}

/**
 * Wrapper component that provides Suspense boundary for BoardHeader.
 */
export function BoardHeaderWrapper({ staleSubmissionIds = [] }: BoardHeaderWrapperProps) {
  return (
    <Suspense fallback={<div className="h-20 shrink-0 border-b" />}>
      <BoardHeader staleSubmissionIds={staleSubmissionIds} />
    </Suspense>
  );
}


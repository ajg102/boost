"use client";

import { BoardHeader } from "components/tenant/dashboard/board-header";

interface BoardHeaderWrapperProps {
  staleSubmissionIds?: string[];
}

export function BoardHeaderWrapper({ staleSubmissionIds = [] }: BoardHeaderWrapperProps) {
  return <BoardHeader staleSubmissionIds={staleSubmissionIds} />;
}

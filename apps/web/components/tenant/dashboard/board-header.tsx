"use client";

import { BoardFilters, useActiveFiltersCount } from "components/tenant/dashboard/board-filters";
import { BoardSettingsSheet } from "components/tenant/dashboard/board-settings-sheet";
import { StickyHeader, StickyHeaderTitle } from "components/tenant/sticky-header";
import { Alert } from "components/ui/alert";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { AlertTriangle, Filter, Settings, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface BoardHeaderProps {
  staleSubmissionIds?: string[];
}

/**
 * Header component for the board view with filters button and badge.
 */
export function BoardHeader({ staleSubmissionIds = [] }: BoardHeaderProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [alertDismissed, setAlertDismissed] = useState(false);
  const activeFiltersCount = useActiveFiltersCount();
  const router = useRouter();

  const handleViewStaleSubmissions = () => {
    if (!staleSubmissionIds || staleSubmissionIds.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    params.set("submissionIds", staleSubmissionIds.join(","));
    router.replace(`?${params.toString()}`);
    setAlertDismissed(true);
  };

  const showAlert = staleSubmissionIds && staleSubmissionIds.length > 0 && !alertDismissed;

  return (
    <>
      <StickyHeader>
        <div className="flex items-center justify-between w-full gap-4">
          <StickyHeaderTitle className="flex-1 min-w-0">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Board View</h1>
              <p className="text-sm text-muted-foreground">Manage form submissions by status</p>
            </div>
          </StickyHeaderTitle>
          <div className="flex items-center gap-2 shrink-0">
            {showAlert && (
              <Alert variant="destructive" className="relative py-1.5 px-3 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span className="text-xs font-medium">{staleSubmissionIds.length} stale</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleViewStaleSubmissions}
                  className="h-6 text-xs px-2"
                >
                  View
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setAlertDismissed(true)}
                  className="h-6 w-6 shrink-0"
                  aria-label="Dismiss alert"
                >
                  <X className="h-3 w-3" />
                </Button>
              </Alert>
            )}
            <Button
              variant="outline"
              onClick={() => setFiltersOpen(true)}
              className="flex items-center gap-2 shrink-0"
            >
              <Filter className="h-4 w-4" />
              Filters
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={() => setSettingsOpen(true)}
              className="flex items-center gap-2 shrink-0"
            >
              <Settings className="h-4 w-4" />
              Settings
            </Button>
          </div>
        </div>
      </StickyHeader>
      <BoardFilters open={filtersOpen} onOpenChange={setFiltersOpen} />
      <BoardSettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} />
    </>
  );
}

"use client";

import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "components/ui/dialog";
import { Input } from "components/ui/input";
import { endOfMonth, format, startOfMonth, startOfToday, subDays } from "date-fns";
import { X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

interface BoardFiltersProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface QuickFilter {
  label: string;
  from: Date;
  to: Date;
}

/**
 * Computes quick filter options with current date values.
 * Called at runtime to ensure dates are always current.
 */
function getQuickFilters(): QuickFilter[] {
  const today = startOfToday();
  return [
    {
      label: "Last 7 days",
      from: subDays(today, 7),
      to: today,
    },
    {
      label: "Last 30 days",
      from: subDays(today, 30),
      to: today,
    },
    {
      label: "This month",
      from: startOfMonth(today),
      to: endOfMonth(today),
    },
  ];
}

/**
 * Hook to count active filters from URL search params.
 */
export function useActiveFiltersCount() {
  const searchParams = useSearchParams();

  return useMemo(() => {
    const fromDate = searchParams.get("from") || "";
    const toDate = searchParams.get("to") || "";
    const userSearch = searchParams.get("search") || "";
    const submissionIds = searchParams.get("submissionIds") || "";

    let count = 0;
    if (fromDate) count++;
    if (toDate) count++;
    if (userSearch) count++;
    if (submissionIds) count++;

    return count;
  }, [searchParams]);
}

/**
 * Board filters component that manages filter state via URL query parameters.
 *
 * Supports filtering by:
 * - Date range
 * - User search (name/email)
 * - Quick date filters
 *
 * Filters are applied only when the "Apply Filters" button is clicked.
 */
export function BoardFilters({ open, onOpenChange }: BoardFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Get current applied filter values from URL
  const appliedFromDate = searchParams.get("from") || "";
  const appliedToDate = searchParams.get("to") || "";
  const appliedSearch = searchParams.get("search") || "";
  const appliedSubmissionIds = searchParams.get("submissionIds") || "";

  // Local state for filter inputs (not applied until user clicks "Apply")
  const [fromDate, setFromDate] = useState(appliedFromDate);
  const [toDate, setToDate] = useState(appliedToDate);
  const [searchInput, setSearchInput] = useState(appliedSearch);

  // Reset local state when modal opens or URL params change externally
  useEffect(() => {
    if (open) {
      setFromDate(appliedFromDate);
      setToDate(appliedToDate);
      setSearchInput(appliedSearch);
    }
  }, [open, appliedFromDate, appliedToDate, appliedSearch]);

  // Apply filters to URL
  const applyFilters = useCallback(() => {
    const params = new URLSearchParams(searchParams);

    // Update params with current local state
    if (fromDate) {
      params.set("from", fromDate);
    } else {
      params.delete("from");
    }

    if (toDate) {
      params.set("to", toDate);
    } else {
      params.delete("to");
    }

    if (searchInput.trim()) {
      params.set("search", searchInput.trim());
    } else {
      params.delete("search");
    }

    const queryString = params.toString();
    router.replace(queryString ? `?${queryString}` : pathname);
    onOpenChange(false);
  }, [router, pathname, searchParams, fromDate, toDate, searchInput, onOpenChange]);

  // Reset filters to empty and apply immediately
  const handleClearFilters = useCallback(() => {
    setFromDate("");
    setToDate("");
    setSearchInput("");
    const params = new URLSearchParams(searchParams);
    params.delete("from");
    params.delete("to");
    params.delete("search");
    params.delete("submissionIds");
    const queryString = params.toString();
    router.replace(queryString ? `?${queryString}` : pathname);
    onOpenChange(false);
  }, [router, pathname, searchParams, onOpenChange]);

  // Close without applying changes
  const handleClose = useCallback(() => {
    // Reset local state to match current URL params
    setFromDate(appliedFromDate);
    setToDate(appliedToDate);
    setSearchInput(appliedSearch);
    onOpenChange(false);
  }, [appliedFromDate, appliedToDate, appliedSearch, onOpenChange]);

  // Compute quick filters lazily when dialog opens to ensure dates are current
  const quickFilters = useMemo(() => getQuickFilters(), [open]);

  // Handle quick filter selection (updates local state only)
  const handleQuickFilter = useCallback((filter: QuickFilter) => {
    setFromDate(format(filter.from, "yyyy-MM-dd"));
    setToDate(format(filter.to, "yyyy-MM-dd"));
  }, []);

  const hasLocalChanges =
    fromDate !== appliedFromDate || toDate !== appliedToDate || searchInput !== appliedSearch;

  const hasActiveFilters =
    fromDate !== "" || toDate !== "" || searchInput.trim() !== "" || appliedSubmissionIds !== "";

  return (
    <Dialog
      open={open}
      onOpenChange={(newOpen) => {
        if (!newOpen) {
          handleClose();
        } else {
          onOpenChange(newOpen);
        }
      }}
    >
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Filters</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          {/* Quick Filters */}
          <div className="space-y-2">
            <span className="text-sm font-medium">Quick filters</span>
            <div className="flex flex-wrap items-center gap-2">
              {quickFilters.map((filter) => {
                const isActive =
                  fromDate === format(filter.from, "yyyy-MM-dd") &&
                  toDate === format(filter.to, "yyyy-MM-dd");

                return (
                  <Button
                    key={filter.label}
                    variant={isActive ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleQuickFilter(filter)}
                    type="button"
                  >
                    {filter.label}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Filter Controls */}
          <div className="space-y-4">
            {/* Date Range */}
            <div className="space-y-2">
              <span className="text-sm font-medium">Date Range</span>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-sm text-muted-foreground">From:</span>
                  <Input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="flex-1"
                  />
                </div>
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-sm text-muted-foreground">To:</span>
                  <Input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="flex-1"
                  />
                </div>
              </div>
            </div>

            {/* User Search */}
            <div className="space-y-2">
              <span className="text-sm font-medium">Search</span>
              <Input
                type="text"
                placeholder="Search by name or email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full"
              />
            </div>

            {/* Active Submission IDs Filter (read-only, set programmatically) */}
            {appliedSubmissionIds && (
              <div className="space-y-2">
                <span className="text-sm font-medium">Submission Filter</span>
                <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                  <Badge variant="secondary" className="text-xs">
                    {appliedSubmissionIds.split(",").length} submission
                    {appliedSubmissionIds.split(",").length !== 1 ? "s" : ""} selected
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    Filtered by specific submission IDs
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-4 border-t">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearFilters}
              type="button"
              disabled={!hasActiveFilters}
            >
              <X className="h-4 w-4 mr-1" />
              Clear all
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={handleClose} type="button">
                Close
              </Button>
              <Button onClick={applyFilters} type="button" disabled={!hasLocalChanges}>
                Apply Filters
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { Button } from "components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "components/ui/collapsible";
import { Input } from "components/ui/input";
import { Label } from "components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { JourneySessionsFilters } from "lib/journey-sessions";
import { ChevronDown, Filter } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { useAdmin } from "../admin-context";

interface JourneyFiltersProps {
  currentFilters: JourneySessionsFilters;
}

/**
 * Renders a collapsible filter panel for journey sessions with controls for tenant, start date, end date, and result limit, and syncs selections to URL query parameters.
 *
 * @param currentFilters - Current filter values used to initialize the controls (`tenantId`, `startDate`, `endDate`, and `limit`)
 * @returns The rendered filter UI as a React element
 */
export function JourneyFilters({ currentFilters }: JourneyFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { tenants } = useAdmin();

  // Helper function to update URL parameters
  const updateFilter = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams);
      if (value === "all" || value === "") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
      router.push(`?${params.toString()}`);
    },
    [searchParams, router]
  );

  return (
    <Collapsible defaultOpen={false} className="bg-transparent">
      <CollapsibleTrigger asChild>
        <Button variant="outline" className="w-full justify-between bg-card">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4" />
            <span>Filters</span>
          </div>
          <ChevronDown className="h-4 w-4" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4 bg-card rounded-lg border p-4">
        <div className="flex flex-col gap-3">
          <Label htmlFor="tenantId">ESO Tenant</Label>
          <Select
            value={currentFilters.tenantId}
            onValueChange={(value) => updateFilter("tId", value)}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="All tenants" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All tenants</SelectItem>
              {tenants.map((tenant) => (
                <SelectItem key={tenant.id} value={tenant.id}>
                  {tenant.display_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-3">
          <Label htmlFor="startDate">Start Date</Label>
          <Input
            id="startDate"
            type="date"
            value={currentFilters.startDate}
            onChange={(e) => updateFilter("from", e.target.value)}
            className="w-full"
          />
        </div>

        <div className="flex flex-col gap-3">
          <Label htmlFor="endDate">End Date</Label>
          <Input
            id="endDate"
            type="date"
            value={currentFilters.endDate}
            onChange={(e) => updateFilter("to", e.target.value)}
            className="w-full"
          />
        </div>

        <div className="flex flex-col gap-3">
          <Label htmlFor="limit">Limit</Label>
          <Select
            value={currentFilters.limit.toString()}
            onValueChange={(value) => updateFilter("limit", value)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="25">25</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="100">100</SelectItem>
              <SelectItem value="250">250</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
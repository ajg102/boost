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
import { ChevronDown, Filter } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

interface PaymentFiltersProps {
  searchQuery: string;
  stateFilter: string;
  activeFilter: string;
}

/**
 * Filters component for payments page
 */
export function PaymentFilters({ searchQuery, stateFilter, activeFilter }: PaymentFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const updateFilter = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams);
      if (value === "all" || value === "") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname);
    },
    [searchParams, router, pathname]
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
      <CollapsibleContent className="space-y-4 grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 bg-card rounded-lg border p-4">
        <div className="flex flex-col gap-3">
          <Label htmlFor="search">Search Tenant</Label>
          <Input
            id="search"
            placeholder="Search by name or slug..."
            value={searchQuery}
            onChange={(e) => updateFilter("search", e.target.value)}
            className="w-full"
          />
        </div>

        <div className="flex flex-col gap-3">
          <Label htmlFor="state">State</Label>
          <Select value={stateFilter} onValueChange={(value) => updateFilter("state", value)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="All states" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All states</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-3">
          <Label htmlFor="active">Quick Filter</Label>
          <Select value={activeFilter} onValueChange={(value) => updateFilter("active", value)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="All tenants" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All tenants</SelectItem>
              <SelectItem value="active">Active only</SelectItem>
              <SelectItem value="suspended">Suspended only</SelectItem>
              <SelectItem value="paid">Paid plans only</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

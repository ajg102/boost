"use client";
import { RangePicker } from "components/range-picker";
import { Button } from "components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "components/ui/collapsible";
import { Label } from "components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { ChevronDown, Filter } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAdmin } from "../admin-context";

/**
 * Render a collapsible analytics filters panel containing a date range picker and an ESO tenant selector.
 *
 * The tenant selector is populated from admin context and updates the `tId` query parameter in the URL when changed; selecting "All tenants" removes the `tId` parameter.
 *
 * @returns A React element for the filters panel.
 */
function AdminAnalyticsFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { tenants } = useAdmin();

  const selectedTenantId = searchParams.get("tId") ?? "";

  const handleTenantChange = (tenantId: string) => {
    const params = new URLSearchParams(searchParams);
    if (tenantId !== "all") {
      params.set("tId", tenantId);
    } else {
      params.delete("tId");
    }
    router.push(`?${params.toString()}`);
  };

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
      <CollapsibleContent className="space-y-4 grid grid-cols-2 gap-4 mt-4 bg-card rounded-lg border p-4">
        <RangePicker align="start" className="col-span-1" />
        <div className="col-span-1 flex flex-col gap-3">
          <Label htmlFor="tId">ESO Tenant</Label>
          <Select
            defaultValue={""}
            value={selectedTenantId || ""}
            onValueChange={handleTenantChange}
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
      </CollapsibleContent>
    </Collapsible>
  );
}

export default AdminAnalyticsFilters;
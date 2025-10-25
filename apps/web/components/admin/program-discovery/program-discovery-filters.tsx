"use client";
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
import type { ProgramDiscoveryStatus } from "types/db";
import { useAdmin } from "../admin-context";

const STATUS_OPTIONS: { value: ProgramDiscoveryStatus | "all" | "default"; label: string }[] = [
  { value: "default", label: "Pending + Approved" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "planned", label: "Planned" },
  { value: "ignored", label: "Ignored" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All statuses" },
];

function ProgramDiscoveryFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { tenants } = useAdmin();

  const selectedTenantId = searchParams.get("tId") ?? "all";
  const selectedStatus = searchParams.get("status") ?? "default";

  const handleTenantChange = (tenantId: string) => {
    const params = new URLSearchParams(searchParams);
    if (tenantId !== "all") {
      params.set("tId", tenantId);
    } else {
      params.delete("tId");
    }
    router.push(`?${params.toString()}`);
  };

  const handleStatusChange = (status: string) => {
    const params = new URLSearchParams(searchParams);
    if (status !== "default") {
      params.set("status", status);
    } else {
      params.delete("status");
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
        <div className="flex flex-col gap-3">
          <Label htmlFor="tId">ESO Tenant</Label>
          <Select value={selectedTenantId} onValueChange={handleTenantChange}>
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
          <Label htmlFor="status">Status</Label>
          <Select value={selectedStatus} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

export default ProgramDiscoveryFilters;

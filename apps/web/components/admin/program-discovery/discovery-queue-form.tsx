"use client";

import { queueDiscoveryJob } from "app/actions/admin/programDiscovery/queueDiscovery";
import { Button } from "components/ui/button";
import { Input } from "components/ui/input";
import { Label } from "components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { useTransition } from "react";
import { toast } from "sonner";
import { useTenants } from "../admin-context";

export default function DiscoveryQueueForm() {
  const { tenants, selectedTenant } = useTenants();
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const result = await queueDiscoveryJob(formData);
      if (result.ok) {
        toast.success("Discovery job queued");
        form.reset();
      } else {
        toast.error(result.error.message ?? "Failed to queue discovery job");
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-lg border border-border bg-card p-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Queue new discovery run</h2>
          <p className="text-sm text-muted-foreground">
            Provide a tenant and base domain to enqueue a sitemap discovery job.
          </p>
        </div>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Queueing..." : "Queue discovery"}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="tenantId">ESO Tenant</Label>
          <Select
            name="tenantId"
            required
            disabled={isPending}
            defaultValue={selectedTenant?.id ?? ""}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select tenant" />
            </SelectTrigger>
            <SelectContent>
              {tenants.map((tenant) => (
                <SelectItem key={tenant.id} value={tenant.id}>
                  {tenant.display_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="domain">Base domain or listing URL</Label>
          <Input
            id="domain"
            name="domain"
            placeholder="https://example.org"
            required
            disabled={isPending}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="sitemapUrl">Sitemap URL (optional)</Label>
          <Input
            id="sitemapUrl"
            name="sitemapUrl"
            placeholder="https://example.org/sitemap.xml"
            disabled={isPending}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="limit">Max candidates</Label>
          <Input
            id="limit"
            name="limit"
            type="number"
            min={1}
            max={500}
            defaultValue={50}
            disabled={isPending}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="keywords">Keywords (comma separated)</Label>
          <Input
            id="keywords"
            name="keywords"
            placeholder="program,accelerator,incubator,grant,start,startup"
            disabled={isPending}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="excludeKeywords">Exclude keywords (comma separated)</Label>
          <Input
            id="excludeKeywords"
            name="excludeKeywords"
            placeholder="event,conference"
            disabled={isPending}
          />
        </div>
      </div>
    </form>
  );
}

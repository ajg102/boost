"use client";

import { deleteTenantLogo } from "app/actions/admin/deleteTenantLogo";
import { uploadTenantLogo } from "app/actions/admin/uploadTenantLogo";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { ChangeEvent } from "react";
import { useRef, useTransition } from "react";
import { toast } from "sonner";

import type { TenantWithMeta } from "services/tenants/getTenants";

import { isErr } from "models/error/utils";

import { Button } from "components/ui/button";
import { Separator } from "components/ui/separator";

const ACCEPTED_MIME_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/svg+xml": "svg",
  "image/webp": "webp",
};

interface TenantLogoManagerProps {
  tenant: TenantWithMeta;
}

function getTenantInitials(name: string, slug: string) {
  const initials = name
    .trim()
    .split(/\s+/)
    .map((word) => word[0]?.toUpperCase())
    .filter(Boolean)
    .slice(0, 3)
    .join("");

  return initials || slug.slice(0, 3).toUpperCase();
}

const ACCEPTED_FILE_TYPES = Object.keys(ACCEPTED_MIME_TYPES).join(",");

export function TenantLogoManager({ tenant }: TenantLogoManagerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSelectClick = () => {
    inputRef.current?.click();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    startTransition(async () => {
      const formData = new FormData();
      formData.append("tenantId", tenant.id);
      formData.append("file", file);

      const result = await uploadTenantLogo(formData);

      if (isErr(result)) {
        toast.error(result.error.message, {
          description: `Request ID: ${result.error.correlationId ?? "unknown"}`,
        });
      } else {
        toast.success("Logo updated");
        router.refresh();
      }

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    });
  };

  const handleRemove = () => {
    startTransition(async () => {
      const formData = new FormData();
      formData.append("tenantId", tenant.id);

      const result = await deleteTenantLogo(formData);

      if (isErr(result)) {
        toast.error(result.error.message, {
          description: `Request ID: ${result.error.correlationId ?? "unknown"}`,
        });
      } else {
        toast.success("Logo removed");
        router.refresh();
      }
    });
  };

  const initials = getTenantInitials(tenant.display_name, tenant.slug);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border bg-muted/40">
          {tenant.theme.logoUrl ? (
            <Image
              key={tenant.theme.logoUrl}
              src={tenant.theme.logoUrl}
              alt={`${tenant.display_name} logo`}
              fill
              className="object-contain"
              sizes="64px"
              priority
            />
          ) : (
            <span className="text-lg font-semibold text-muted-foreground">{initials}</span>
          )}
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium">Tenant logo</p>
          <p className="text-xs text-muted-foreground">
            Upload an SVG, PNG, JPEG, or WebP logo. We recommend transparent backgrounds and a
            minimum size of 160×160px.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={handleSelectClick}
              disabled={isPending}
            >
              {isPending ? "Uploading…" : "Upload logo"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={handleRemove}
              disabled={isPending || !tenant.theme.logoUrl}
            >
              Remove
            </Button>
          </div>
        </div>
      </div>
      <Separator />
      <p className="text-xs text-muted-foreground">
        Logos are served via our asset CDN with strong caching and ETag support. Updating the logo
        automatically busts caches across tenant experiences.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_FILE_TYPES}
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}

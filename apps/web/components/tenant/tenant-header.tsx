"use client";

import ProfileButton from "components/profile-button";
import { useTheme } from "components/theme-provider";
import Image from "next/image";
import Link from "next/link";

/**
 * Renders the tenant header showing the tenant brand, display name, and a user profile area.
 *
 * Prefers the tenant logo when available; otherwise displays up to three uppercase initials derived from the tenant's display name.
 *
 * @returns The header JSX element, or `null` if no tenant is available.
 */
export function TenantHeader() {
  const { theme, tenant } = useTheme();
  if (!tenant) return null;

  const initials =
    tenant.display_name
      .trim()
      .split(/\s+/)
      .map((w) => w[0]?.toUpperCase())
      .filter(Boolean)
      .slice(0, 3)
      .join("") || tenant.slug.slice(0, 3).toUpperCase();

  // Create absolute URL for tenant subdomain
  const tenantUrl =
    process.env.NODE_ENV === "production"
      ? `https://${tenant.slug}.${process.env.NEXT_PUBLIC_APEX_DOMAIN}`
      : `http://${tenant.slug}.${process.env.NEXT_PUBLIC_APEX_DOMAIN}:3000`;

  return (
    <header className="w-full border-b bg-background/80 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
        <Link href={tenantUrl} className="flex items-center gap-3">
          <div className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-primary/10">
            {theme.logoUrl ? (
              <Image
                src={theme.logoUrl}
                alt={`${tenant.display_name} logo`}
                fill
                sizes="32px"
                className="object-contain"
                priority
              />
            ) : (
              <span className="text-xs font-semibold text-primary">{initials}</span>
            )}
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold leading-none">{tenant.display_name}</span>
            <span className="text-xs text-muted-foreground">Powered theme</span>
          </div>
        </Link>

        <ProfileButton />
      </div>
    </header>
  );
}

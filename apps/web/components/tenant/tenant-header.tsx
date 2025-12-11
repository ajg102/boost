"use client";

import ProfileButton from "components/profile-button";
import { useTheme } from "components/theme-provider";
import { Avatar, AvatarFallback, AvatarImage } from "components/ui/avatar";
import { Button } from "components/ui/button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DashboardSettings } from "./dashboard/dashboard-settings-context";

/**
 * Renders the tenant header showing the tenant brand, display name, and a user profile area.
 *
 * Prefers the tenant logo when available; otherwise displays up to three uppercase initials derived from the tenant's display name.
 *
 * @returns The header JSX element, or `null` if no tenant is available.
 */
export function TenantHeader({ settings }: { settings: DashboardSettings }) {
  const { theme, tenant } = useTheme();
  const pathname = usePathname();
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

  const isMember = settings.isEditor || settings.isViewer;
  const isDashboardRoute = pathname.startsWith("/dashboard");

  const enable_resources = settings.settings.feature_flags?.enable_resources ?? false;

  return (
    <header className="w-full border-b bg-background/80 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href={tenantUrl} className="flex items-center gap-3  ">
            <Avatar className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center">
              <AvatarImage
                src={theme.logoUrl ?? undefined}
                alt={tenant ? `${tenant.display_name} logo` : "Logo"}
                className="h-7 w-7 object-contain"
              />
              <AvatarFallback className="text-xs font-semibold text-primary-foreground bg-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <span className="text-sm font-semibold leading-none">{tenant.display_name}</span>
            </div>
          </Link>
          {!isDashboardRoute && enable_resources ? (
            <Link
              href={`/resources`}
              className={`text-sm font-medium transition-colors relative ${
                pathname.startsWith("/resources")
                  ? "text-primary after:absolute after:bottom-[-8px] after:left-0 after:right-0 after:h-0.5 after:bg-primary"
                  : "text-muted-foreground hover:text-primary"
              }`}
            >
              Resources
            </Link>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          {isMember ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/dashboard`}>
                <span>Organization Dashboard</span>
              </Link>
            </Button>
          ) : null}

          <ProfileButton />
        </div>
      </div>
    </header>
  );
}

"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { useTheme } from "components/theme-provider";
import { Avatar, AvatarFallback, AvatarImage } from "components/ui/avatar";
import { Button } from "components/ui/button";
import { cn } from "lib/utils";
import {
  ChevronLeft,
  ChevronRight,
  Columns3,
  Folder,
  LayoutDashboard,
  Settings,
  Users,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

interface TenantSidebarContextValue {
  isCollapsed: boolean;
  toggle: () => void;
}

const TenantSidebarContext = createContext<TenantSidebarContextValue | null>(null);

export function useTenantSidebar() {
  const context = useContext(TenantSidebarContext);
  if (!context) {
    throw new Error("useTenantSidebar must be used within TenantSidebarProvider");
  }
  return context;
}

interface TenantSidebarProviderProps {
  children: React.ReactNode;
  defaultCollapsed?: boolean;
}

export function TenantSidebarProvider({
  children,
  defaultCollapsed = false,
}: TenantSidebarProviderProps) {
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);

  const toggle = useCallback(() => {
    setIsCollapsed((prev) => !prev);
  }, []);

  const value = useMemo(
    () => ({
      isCollapsed,
      toggle,
    }),
    [isCollapsed, toggle]
  );

  return <TenantSidebarContext.Provider value={value}>{children}</TenantSidebarContext.Provider>;
}

interface TenantSidebarProps {
  className?: string;
}

export function TenantSidebar({ className }: TenantSidebarProps) {
  const { isCollapsed } = useTenantSidebar();
  const { theme, tenant } = useTheme();
  const params = useParams();
  const pathname = usePathname();
  const tenantSlug = params.tenantSlug as string;
  const [mounted, setMounted] = useState(false);

  // Prevent hydration mismatch by only calculating active state on client
  useEffect(() => {
    setMounted(true);
  }, []);

  const navItems = useMemo(
    () => [
      {
        title: "Dashboard",
        url: `/dashboard`,
        icon: LayoutDashboard,
        isActive: mounted
          ? pathname === `/dashboard` ||
            (pathname.startsWith(`/dashboard/submission`) &&
              !pathname.startsWith(`/dashboard/board`))
          : false,
      },
      {
        title: "Board",
        url: `/dashboard/board`,
        icon: Columns3,
        isActive: mounted && pathname === `/dashboard/board`,
      },
      {
        title: "Founders",
        url: `/dashboard/users`,
        icon: Users,
        isActive: mounted && pathname.startsWith(`/dashboard/users`),
      },
      {
        title: "Integrations",
        url: `/dashboard/integrations`,
        icon: Zap,
        isActive: mounted && pathname.startsWith(`/dashboard/integrations`),
      },
      {
        title: "Resources",
        url: `/dashboard/resources`,
        icon: Folder,
        isActive: mounted && pathname.startsWith(`/dashboard/resources`),
      },
      {
        title: "Settings",
        url: `/dashboard/settings`,
        icon: Settings,
        isActive: mounted && pathname.startsWith(`/dashboard/settings`),
      },
    ],
    [mounted, pathname]
  );

  const initials =
    tenant?.display_name
      .trim()
      .split(/\s+/)
      .map((w) => w[0]?.toUpperCase())
      .filter(Boolean)
      .slice(0, 3)
      .join("") ||
    tenant?.slug.slice(0, 3).toUpperCase() ||
    "";

  // Create absolute URL for tenant subdomain
  const tenantUrl =
    process.env.NODE_ENV === "production"
      ? `https://${tenantSlug}.${process.env.NEXT_PUBLIC_APEX_DOMAIN}/dashboard`
      : `http://${tenantSlug}.${process.env.NEXT_PUBLIC_APEX_DOMAIN}:3000/dashboard`;

  return (
    <aside
      className={cn(
        "bg-sidebar text-sidebar-foreground flex h-full flex-col border-r transition-all duration-200",
        isCollapsed ? "w-16" : "w-64",
        className
      )}
    >
      <div className="flex h-14 items-center justify-between border-b px-4">
        {!isCollapsed && tenant && (
          <Link href={tenantUrl} className="flex items-center gap-3 flex-1 min-w-0">
            <Avatar className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center shrink-0">
              <AvatarImage
                src={theme?.logoUrl ?? undefined}
                alt={`${tenant.display_name} logo`}
                className="h-7 w-7 object-contain"
              />
              <AvatarFallback className="text-xs font-semibold text-primary-foreground bg-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-semibold leading-none truncate">
                {tenant.display_name}
              </span>
            </div>
          </Link>
        )}
        {isCollapsed && tenant && (
          <Link href={tenantUrl} className="flex items-center justify-center w-full">
            <Avatar className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center">
              <AvatarImage
                src={theme?.logoUrl ?? undefined}
                alt={`${tenant.display_name} logo`}
                className="h-7 w-7 object-contain"
              />
              <AvatarFallback className="text-xs font-semibold text-primary-foreground bg-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
          </Link>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto p-2">
        <ul className="space-y-1">
          {navItems.map((item) => (
            <li key={item.url}>
              <Link
                href={item.url}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  item.isActive && "bg-sidebar-accent text-sidebar-accent-foreground",
                  isCollapsed && "justify-center px-2"
                )}
              >
                <item.icon className="size-4 shrink-0" />
                {!isCollapsed && <span>{item.title}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="border-t p-2">
        <TenantSidebarToggle />
      </div>
    </aside>
  );
}

function TenantSidebarToggle() {
  const { isCollapsed, toggle } = useTenantSidebar();

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      className="h-8 w-8"
      aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
    >
      {isCollapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
    </Button>
  );
}

interface TenantSidebarContentProps {
  children: React.ReactNode;
  className?: string;
}

export function TenantSidebarContent({ children, className }: TenantSidebarContentProps) {
  return <main className={cn("flex-1 overflow-y-auto", className)}>{children}</main>;
}

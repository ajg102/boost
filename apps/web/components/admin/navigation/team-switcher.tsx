"use client";

import { ChevronsUpDown } from "lucide-react";
import Image from "next/image";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "components/ui/sidebar";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdmin } from "../admin-context";

/**
 * Renders a tenant switcher dropdown used in the admin sidebar.
 *
 * Shows the currently selected tenant (avatar, name, plan) and a list of organizations;
 * each entry links to /admin/{tenantId}{currentRoute} (or /admin for the default) and highlights the active selection.
 *
 * @returns The rendered sidebar menu element containing the team switcher dropdown.
 */
export function TeamSwitcher() {
  const { isMobile } = useSidebar();
  const { selectedTenant, tenants } = useAdmin();
  const pathname = usePathname();

  // Extract the current route after the tenant ID
  // e.g., "/admin/tenant123/forms" -> "/forms"
  const currentRoute = selectedTenant?.id
    ? pathname.replace(/^\/admin\/[^\/]+/, "") || "/overview"
    : "/overview";

  const initials = (selectedTenant?.display_name ?? "Boost")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <div
                className="relative flex aspect-square size-8 items-center justify-center overflow-hidden rounded-lg"
                style={{ backgroundColor: selectedTenant?.theme.primaryColor ?? "#0f172a" }}
              >
                {selectedTenant?.theme?.logoUrl ? (
                  <Image
                    src={selectedTenant.theme.logoUrl}
                    alt={`${selectedTenant.display_name} logo`}
                    fill
                    sizes="32px"
                    className="object-contain p-1"
                  />
                ) : (
                  <span
                    className="text-xs font-semibold text-primary"
                    style={{ color: selectedTenant?.theme?.primaryForegroundColor ?? "#fbfbf9" }}
                  >
                    {initials}
                  </span>
                )}
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">
                  {selectedTenant?.display_name ?? "Boost"}
                </span>
                <span className="truncate text-xs">
                  {(selectedTenant?.plan as string) ?? "Enterprise"}
                </span>
              </div>
              <ChevronsUpDown className="ml-auto" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={4}
          >
            <DropdownMenuItem className="gap-2 p-2" asChild>
              <Link
                href={`/admin`}
                className={`flex flex-col items-start leading-tight ${
                  !selectedTenant ? "bg-accent text-accent-foreground" : ""
                }`}
              >
                <p className="flex items-center gap-2">
                  Boost
                  {!selectedTenant && (
                    <span className="text-xs text-muted-foreground">(current)</span>
                  )}
                </p>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-muted-foreground text-xs">
              Organizations
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {tenants.map((t) => {
              const isSelected = selectedTenant?.id === t.id;
              return (
                <DropdownMenuItem key={t.id} className="gap-2 p-2" asChild>
                  <Link
                    href={`/admin/${t.id}${currentRoute}`}
                    className={`flex flex-col items-start leading-tight ${
                      isSelected ? "bg-accent text-accent-foreground" : ""
                    }`}
                  >
                    <p className="flex items-center gap-2">
                      {t.display_name}
                      {isSelected && (
                        <span className="text-xs text-muted-foreground">(current)</span>
                      )}
                    </p>
                    {/* <p className="text-muted-foreground text-xs">{t.plan as string}</p> */}
                  </Link>
                  {/* <div className="flex size-6 items-center justify-center rounded-md border">
                    <team.logo className="size-3.5 shrink-0" />
                  </div> */}
                </DropdownMenuItem>
              );
            })}
            <DropdownMenuSeparator />
            {/* <DropdownMenuItem className="gap-2 p-2">
              <div className="flex size-6 items-center justify-center rounded-md border bg-transparent">
                <Plus className="size-4" />
              </div>
              <div className="text-muted-foreground font-medium">Add team</div>
            </DropdownMenuItem> */}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

"use client";

import { ChevronsUpDown, LogOut } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "components/ui/sidebar";
import { ANONYMOUS_COOKIE_NAME } from "lib/auth/session";
import { signOut, useSession } from "next-auth/react";

/**
 * Clear the anonymous cookie to prevent automatic re-signin
 */
function clearAnonymousCookie() {
  document.cookie = `${ANONYMOUS_COOKIE_NAME}=; Path=/; SameSite=Lax; Max-Age=0;`;
}

/**
 * Render a navigation item showing the current user's avatar, name, and email with a dropdown of account actions.
 *
 * The dropdown displays a compact user summary and a "Log out" action. If no authenticated session is present, nothing is rendered.
 *
 * @returns A React element containing the user avatar and dropdown menu, or `null` when no session is available.
 */
export function NavUser() {
  const { isMobile } = useSidebar();
  const { data: session } = useSession();

  if (!session) return null;

  const user = session.user;
  const initials = user.name
    ?.split(" ")
    .map((name) => name.charAt(0))
    .join("");
  const name = user.name ?? "Admin User";
  const email = user.email ?? "admin@example.com";
  const avatar = user.image ?? undefined;

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="h-8 w-8 rounded-lg">
                <AvatarImage src={avatar} alt={name} />
                <AvatarFallback className="rounded-lg">{initials}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{name}</span>
                <span className="truncate text-xs">{email}</span>
              </div>
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage src={avatar} alt={name} />
                  <AvatarFallback className="rounded-lg">{initials}</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{name}</span>
                  <span className="truncate text-xs">{email}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                clearAnonymousCookie();
                signOut();
              }}
            >
              <LogOut />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

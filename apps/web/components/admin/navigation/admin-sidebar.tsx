"use client";

import * as React from "react";

import { Form } from "@boost/types";
import { NavMain } from "components/admin/navigation/nav-main";
import { NavUser } from "components/admin/navigation/nav-user";
import { TeamSwitcher } from "components/admin/navigation/team-switcher";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "components/ui/sidebar";

/**
 * Render an admin sidebar with team switching, main navigation driven by forms, user actions, and a sidebar rail.
 *
 * @param forms - Array of form definitions passed to the main navigation
 * @param props - Additional props forwarded to the underlying Sidebar component
 * @returns The assembled Sidebar element containing TeamSwitcher, NavMain, NavUser, and SidebarRail
 */
export function AdminSidebar({
  forms,
  ...props
}: React.ComponentProps<typeof Sidebar> & { forms: Form[] }) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <NavMain forms={forms} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
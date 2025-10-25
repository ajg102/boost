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

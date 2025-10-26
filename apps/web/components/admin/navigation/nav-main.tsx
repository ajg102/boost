"use client";

import {
  Bot,
  Building2,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Palette,
  Users,
} from "lucide-react";

import { Form } from "@boost/types";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "components/ui/collapsible";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "components/ui/sidebar";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useMemo } from "react";
import { useAdmin } from "../admin-context";

interface NavItem {
  title: string;
  url: string;
  icon: any;
  isActive: boolean;
  items?: NavSubItem[];
}

interface NavSubItem {
  title: string;
  url: string;
  isActive: boolean;
  id: string;
}

/**
 * Renders the left-side navigation for the admin platform, adapting to global admin view or a selected tenant.
 *
 * When no tenantId is present in route params, renders top-level admin items (Overview, Onboard, Analytics, Activity).
 * When a tenantId is present, renders tenant-scoped top-level routes (Overview, Theme, CRM, Agent Config) and expandable
 * "Forms" and "Programs" sections. "Forms" sub-items are derived from the provided `forms` list (deduplicated by slug,
 * preferring a published form's title for each slug). "Programs" sub-items are built from `selectedTenant.programs` when available.
 * Active states for items and sections are derived from the current pathname.
 *
 * @param forms - Array of Form records used to populate the tenant "Forms" section (deduplicated by slug).
 * @returns The navigation Sidebar React element for the admin platform.
 */
export function NavMain({ forms }: { forms: Form[] }) {
  const params = useParams();
  const pathname = usePathname();
  const { selectedTenant } = useAdmin();

  const items = useMemo((): NavItem[] => {
    const tenantId = params.tenantId as string;
    if (!tenantId) {
      const adminItems: NavItem[] = [
        {
          title: "Overview",
          url: `/admin`,
          icon: LayoutDashboard,
          isActive: pathname === `/admin`,
        },
        {
          title: "Onboard",
          url: `/admin/onboard`,
          icon: Users,
          isActive: pathname === `/admin/onboard`,
        },

        // {
        //   title: "Analytics",
        //   url: `/admin/analytics`,
        //   icon: ChartBar,
        //   isActive: pathname === `/admin/analytics`,
        // },
        // {
        //   title: "Activity",
        //   url: `/admin/activity`,
        //   icon: Activity,
        //   isActive: pathname === `/admin/activity`,
        // },
      ];
      return adminItems;
    }

    // Top-level routes (non-expandable)
    const topLevelRoutes: NavItem[] = [
      {
        title: "Overview",
        url: `/admin/${tenantId}/overview`,
        icon: LayoutDashboard,
        isActive: pathname === `/admin/${tenantId}/overview`,
      },
      {
        title: "Theme",
        url: `/admin/${tenantId}/theme`,
        icon: Palette,
        isActive: pathname === `/admin/${tenantId}/theme`,
      },
      {
        title: "CRM",
        url: `/admin/${tenantId}/crm`,
        icon: Users,
        isActive: pathname === `/admin/${tenantId}/crm`,
      },
      {
        title: "Agent Config",
        url: `/admin/${tenantId}/agent`,
        icon: Bot,
        isActive: pathname === `/admin/${tenantId}/agent`,
      },
    ];

    // Expandable sections with sub-items
    const expandableSections: NavItem[] = [];

    // Forms section
    if (selectedTenant) {
      const tenantForms = forms.filter((f) => f.tenant_id === selectedTenant.id);
      const uniqueSlugs = [...new Set(tenantForms.map((f) => f.slug))];

      const formsItems = uniqueSlugs.map((slug) => ({
        title:
          tenantForms.find((f) => f.state === "published" && f.slug === slug)?.title ||
          tenantForms.find((f) => f.slug === slug)?.title ||
          slug,
        url: `/admin/${tenantId}/forms/${slug}`,
        isActive: pathname === `/admin/${tenantId}/forms/${slug}`,
        id: slug,
      }));

      expandableSections.push({
        title: "Forms",
        url: `/admin/${tenantId}/forms`,
        icon: FileText,
        isActive: pathname.startsWith(`/admin/${tenantId}/forms`),
        items: formsItems,
      });
    } else {
      // If no forms, show just the main forms page
      expandableSections.push({
        title: "Forms",
        url: `/admin/${tenantId}/forms`,
        icon: FileText,
        isActive: pathname === `/admin/${tenantId}/forms`,
        items: [],
      });
    }

    // Programs section
    if (selectedTenant?.programs && selectedTenant.programs.length > 0) {
      const programsItems = selectedTenant.programs.map((program) => ({
        title: program.name || program.slug,
        url: `/admin/${tenantId}/programs/${program.program_id}`,
        isActive: pathname === `/admin/${tenantId}/programs/${program.program_id}`,
        id: program.program_id,
      }));

      expandableSections.push({
        title: "Programs",
        url: `/admin/${tenantId}/programs`,
        icon: Building2,
        isActive: pathname.startsWith(`/admin/${tenantId}/programs`),
        items: programsItems,
      });
    } else {
      // If no programs, show just the main programs page
      expandableSections.push({
        title: "Programs",
        url: `/admin/${tenantId}/programs`,
        icon: Building2,
        isActive: pathname === `/admin/${tenantId}/programs`,
        items: [],
      });
    }

    return [...topLevelRoutes, ...expandableSections];
  }, [params.tenantId, pathname, selectedTenant, forms]);
  return (
    <SidebarGroup>
      <SidebarGroupLabel>Platform</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => {
          // If item has no sub-items, render as a simple link
          if (!item.items || item.items.length === 0) {
            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton asChild isActive={item.isActive}>
                  <Link href={item.url}>
                    {item.icon && <item.icon />}
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          }

          // If item has sub-items, render as collapsible
          return (
            <Collapsible
              key={item.title}
              asChild
              open={item.isActive}
              className="group/collapsible"
            >
              <SidebarMenuItem>
                <CollapsibleTrigger asChild>
                  <SidebarMenuButton tooltip={item.title} isActive={item.isActive} asChild>
                    <Link href={item.url}>
                      {item.icon && <item.icon />}
                      <span>{item.title}</span>
                      <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                    </Link>
                  </SidebarMenuButton>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <SidebarMenuSub>
                    {item.items.map((subItem) => (
                      <SidebarMenuSubItem key={subItem.id}>
                        <SidebarMenuSubButton asChild isActive={subItem.isActive}>
                          <Link href={subItem.url}>
                            <span>{subItem.title}</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                </CollapsibleContent>
              </SidebarMenuItem>
            </Collapsible>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}

"use client";
import { Button } from "components/ui/button";
import { SidebarTrigger } from "components/ui/sidebar";
import { ExternalLink, TrendingUpIcon } from "lucide-react";
import Link from "next/link";
import { useAdmin } from "../admin-context";

const AdminHeader = () => {
  const { selectedTenant } = useAdmin();
  return (
    <header className="flex border-b h-20 bg-card shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-16">
      <div className="flex items-center justify-between w-full px-6">
        <div className="flex items-center gap-3">
          <SidebarTrigger className="h-8 w-8 text-primary" />
          <TrendingUpIcon className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">Admin Dashboard</h1>
            <p className="text-sm text-muted-foreground group-has-data-[collapsible=icon]/sidebar-wrapper:hidden">
              Manage tenant configurations and settings
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {selectedTenant && (
            <Button asChild variant="outline" size="sm" disabled={!selectedTenant}>
              <Link
                href={`https://${selectedTenant?.slug}.${process.env.NEXT_PUBLIC_APEX_DOMAIN}`}
                rel="noopener noreferrer"
                target="_blank"
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Preview ESO Site
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};

export default AdminHeader;

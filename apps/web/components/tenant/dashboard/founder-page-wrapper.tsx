"use client";

import type {
  FormSubmission,
  FounderActionItem,
  FounderDocument,
  FounderProfile,
  FounderVenture,
  JourneyTodo,
  User,
} from "@boost/types";
import { StickyHeader, StickyHeaderTitle } from "components/tenant/sticky-header";
import { Button } from "components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "components/ui/tabs";
import {
  Building2,
  CheckSquare,
  FileCheck,
  FileText,
  MessageSquare,
  User as UserIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FounderActionItemsTab } from "./founders/founder-action-items-tab";
import { FounderDemographicsTab } from "./founders/founder-demographics-tab";
import { FounderDocumentsTab } from "./founders/founder-documents-tab";
import { FounderNotesTab } from "./founders/founder-notes-tab";
import { FounderSubmissionsTab } from "./founders/founder-submissions-tab";
import { FounderVenturesTab } from "./founders/founder-ventures-tab";

interface FounderPageWrapperProps {
  user: User;
  tenantId: string;
  tenantSlug: string;
  profile: FounderProfile;
  initialData?: {
    ventures?: FounderVenture[];
    actionItems?: FounderActionItem[];
    proposedTodos?: JourneyTodo[];
    notes?: any[];
    documents?: FounderDocument[];
    submissions?: FormSubmission[];
  };
}

/**
 * Client wrapper component that finds the scrollable parent container
 * and passes its ref to StickyHeader for scroll tracking.
 */
export function FounderPageWrapper({
  user,
  tenantId,
  tenantSlug,
  profile,
  initialData,
}: FounderPageWrapperProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState("demographics");

  useEffect(() => {
    // Find the scrollable parent container (TenantSidebarContent)
    if (wrapperRef.current) {
      let parent = wrapperRef.current.parentElement;
      while (parent) {
        const style = window.getComputedStyle(parent);
        if (style.overflowY === "auto" || style.overflowY === "scroll") {
          scrollContainerRef.current = parent as HTMLDivElement;
          break;
        }
        parent = parent.parentElement;
      }
    }
  }, []);

  return (
    <div ref={wrapperRef}>
      <StickyHeader
        backButton={true}
        showScrollToTop={true}
        contentContainerRef={scrollContainerRef}
      >
        <StickyHeaderTitle className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{user.name}</h1>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href={`mailto:${user.email}`}>Contact Founder</Link>
          </Button>
        </StickyHeaderTitle>
      </StickyHeader>
      <div className="px-4 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger className="cursor-pointer" value="demographics">
              <UserIcon className="h-4 w-4 mr-2" />
              Demographics
            </TabsTrigger>
            <TabsTrigger className="cursor-pointer" value="ventures">
              <Building2 className="h-4 w-4 mr-2" />
              Ventures
            </TabsTrigger>
            <TabsTrigger className="cursor-pointer" value="action-items">
              <CheckSquare className="h-4 w-4 mr-2" />
              Action Items
            </TabsTrigger>
            <TabsTrigger className="cursor-pointer" value="notes">
              <MessageSquare className="h-4 w-4 mr-2" />
              Comments
            </TabsTrigger>
            <TabsTrigger className="cursor-pointer" value="documents">
              <FileText className="h-4 w-4 mr-2" />
              Documents
            </TabsTrigger>
            <TabsTrigger className="cursor-pointer" value="submissions">
              <FileCheck className="h-4 w-4 mr-2" />
              Submissions
            </TabsTrigger>
          </TabsList>

          <TabsContent value="demographics" className="space-y-6 mt-6">
            <FounderDemographicsTab profile={profile} tenantSlug={tenantSlug} />
          </TabsContent>

          <TabsContent value="ventures" className="space-y-6 mt-6">
            <FounderVenturesTab
              founderProfileId={profile.id}
              userId={user.id}
              tenantSlug={tenantSlug}
            />
          </TabsContent>

          <TabsContent value="action-items" className="space-y-6 mt-6">
            <FounderActionItemsTab
              founderProfileId={profile.id}
              userId={user.id}
              tenantSlug={tenantSlug}
            />
          </TabsContent>

          <TabsContent value="notes" className="space-y-6 mt-6">
            <FounderNotesTab
              founderProfileId={profile.id}
              tenantId={tenantId}
              tenantSlug={tenantSlug}
            />
          </TabsContent>

          <TabsContent value="documents" className="space-y-6 mt-6">
            <FounderDocumentsTab founderProfileId={profile.id} tenantSlug={tenantSlug} />
          </TabsContent>

          <TabsContent value="submissions" className="space-y-6 mt-6">
            <FounderSubmissionsTab userId={user.id} tenantSlug={tenantSlug} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

"use client";

import { BoardStatusesSettings } from "components/tenant/dashboard/board-statuses-settings";
import { Button } from "components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "components/ui/tabs";
import { X } from "lucide-react";
import { useParams } from "next/navigation";

interface BoardSettingsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Board settings sheet with tabs for different board configuration options.
 */
export function BoardSettingsSheet({ open, onOpenChange }: BoardSettingsSheetProps) {
  const params = useParams();
  const tenantSlug = params.tenantSlug as string;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-6xl flex flex-col p-0">
        <SheetHeader className="sticky top-0 z-10 bg-background border-b pb-4 px-6 pt-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <SheetTitle>Board Settings</SheetTitle>
              <SheetDescription>Configure board view options and preferences</SheetDescription>
            </div>
            <SheetClose asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0"
                aria-label="Close board settings"
              >
                <X className="h-4 w-4" />
              </Button>
            </SheetClose>
          </div>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="container mx-auto max-w-6xl">
            <Tabs defaultValue="statuses" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="statuses">Board Statuses</TabsTrigger>
                <TabsTrigger value="preferences" disabled>
                  Preferences
                </TabsTrigger>
              </TabsList>
              <TabsContent value="statuses" className="mt-6">
                <BoardStatusesSettings tenantSlug={tenantSlug} />
              </TabsContent>
              <TabsContent value="preferences" className="mt-6">
                <div className="text-center py-8 text-muted-foreground">
                  <p className="text-sm">Preferences coming soon</p>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

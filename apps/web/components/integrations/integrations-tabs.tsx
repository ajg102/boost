"use client";

import { Integration } from "@boost/db";
import IntegrationConnections from "components/integrations/connections/connections";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "components/ui/tabs";
import { useRouter, useSearchParams } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { toast } from "sonner";
import { useIntegrations } from "./integrations-context";
import { IntegrationsList } from "./integrations-list";

interface IntegrationsTabsProps {
  integrations: (Integration & { form_name: string; provider_name: string })[];
}

function IntegrationsTabs({ integrations }: IntegrationsTabsProps) {
  const { connections } = useIntegrations();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") || "integrations";
  const hasProcessedOAuth = useRef(false);

  const handleTabChange = (value: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set("tab", value);
    router.replace(url.toString());
  };

  useLayoutEffect(() => {
    const oauthSuccessResponse = searchParams.get("success");
    const oauthErrorResponse = searchParams.get("error");

    if ((!oauthSuccessResponse && !oauthErrorResponse) || hasProcessedOAuth.current) {
      return;
    }

    hasProcessedOAuth.current = true;

    requestAnimationFrame(() => {
      if (oauthSuccessResponse) {
        toast.success("Connection successful");
      }
      if (oauthErrorResponse) {
        toast.error(`Connection failed: ${oauthErrorResponse}`);
      }

      const url = new URL(window.location.href);
      url.searchParams.delete("success");
      url.searchParams.delete("error");

      setTimeout(() => {
        router.replace(url.toString());
        hasProcessedOAuth.current = false;
      }, 100);
    });
  }, [searchParams, router]);
  return (
    <Tabs defaultValue={tab} onValueChange={handleTabChange} className="w-full mt-6">
      <TabsList className="w-full">
        <TabsTrigger value="integrations">Integrations</TabsTrigger>
        <TabsTrigger value="connections">Connections</TabsTrigger>
      </TabsList>
      <TabsContent value="connections">
        <IntegrationConnections connections={connections} />
      </TabsContent>
      <TabsContent value="integrations">
        <IntegrationsList integrations={integrations} />
      </TabsContent>
    </Tabs>
  );
}

export default IntegrationsTabs;

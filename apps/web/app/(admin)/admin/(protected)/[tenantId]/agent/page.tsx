import { initDao, knex } from "@boost/db";
import { AiPreferencesForm } from "components/admin/ai-preferences-form";
import { Card, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { AiPreferences } from "models/ai-preferences.zod";

interface AdminTenantAgentPageProps {
  params: Promise<{ tenantId: string }>;
}

/**
 * Render the AI agent configuration page for a specific tenant.
 *
 * Fetches the tenant by ID and displays an AI Agent Configuration UI initialized
 * with any stored AI preferences. If the tenant cannot be found, renders a
 * "Tenant Not Found" card.
 *
 * @param params - A promise that resolves to an object containing `tenantId`
 * @returns A JSX element that renders the AI Agent Configuration UI for the tenant, or a "Tenant Not Found" card if the tenant does not exist.
 */
export default async function AdminTenantAgentPage({ params }: AdminTenantAgentPageProps) {
  const { tenantId } = await params;
  const dao = initDao(knex());

  const tenant = await dao.tenant.getTenantById(tenantId);

  if (!tenant) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Tenant Not Found</CardTitle>
          <CardDescription>The requested tenant could not be found.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  // Parse existing AI preferences or use defaults
  let initialPreferences: AiPreferences | undefined;
  try {
    if (tenant.ai_prefs_json && typeof tenant.ai_prefs_json === "object") {
      initialPreferences = tenant.ai_prefs_json as AiPreferences;
    }
  } catch (error) {
    console.error("Error parsing AI preferences:", error);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>AI Agent Configuration</CardTitle>
          <CardDescription>
            Configure AI agent preferences and behavior for {tenant.display_name}
          </CardDescription>
        </CardHeader>
      </Card>

      <AiPreferencesForm tenantId={tenantId} initialPreferences={initialPreferences} />
    </div>
  );
}
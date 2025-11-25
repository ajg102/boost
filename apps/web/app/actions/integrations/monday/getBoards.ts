"use server";

import { initDao, knex } from "@boost/db";
import { tenantSettingsSchema } from "models/tenant/settings";

const MONDAY_ENDPOINT = "https://api.monday.com/v2";

export interface MondayBoard {
  id: string;
  name: string;
  groups?: Array<{ id: string; title: string }>;
}

/**
 * Fetches boards from Monday.com for the authenticated user using OAuth credentials.
 * Only returns boards that the user has access to.
 */
export async function getMondayBoards(tenantSlug: string): Promise<MondayBoard[]> {
  const dao = initDao(knex());
  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
  if (!tenant) {
    throw new Error("Tenant not found");
  }

  // Get tenant settings
  const tenantSettingsRecord = await knex()
    .from("tenant_settings_aggregated")
    .where("tenant_id", tenant.id)
    .first("settings");

  const settings = tenantSettingsSchema.parse(tenantSettingsRecord?.settings ?? {});
  const credentials = settings.crm?.monday?.credentials;

  if (!credentials || typeof credentials !== "object") {
    throw new Error("Monday.com credentials not configured");
  }

  // Extract access_token from credentials (OAuth token response)
  const accessToken =
    "access_token" in credentials && typeof credentials.access_token === "string"
      ? credentials.access_token
      : null;

  if (!accessToken) {
    throw new Error("Monday.com access token not found");
  }

  // Query to get user's boards with groups
  const query = `
    query {
      boards(limit: 100) {
        id
        name
        groups {
          id
          title
        }
      }
    }
  `;

  const response = await fetch(MONDAY_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: accessToken,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query }),
  });

  const json = await response.json();

  if (json.errors) {
    const msg = json.errors.map((e: any) => e.message).join("; ");
    throw new Error(`Monday API error: ${msg}`);
  }

  return json.data.boards || [];
}

import { DecryptedTenantCrmConfig, encrypt, initDao, knex } from "@boost/db";
import { TenantCrmConfig } from "@boost/types";

const refreshAccessToken = async (connection: DecryptedTenantCrmConfig) => {
  const { refresh_token, crm_provider_id } = connection;
  if (!refresh_token) {
    throw new Error("No refresh token found");
  }
  const db = knex();
  const dao = initDao(db);
  const crmConfig = await dao.integrations.getProviderById(crm_provider_id);
  if (!crmConfig) {
    throw new Error("CRM provider not found");
  }
  switch (crmConfig.name) {
    case "hubspot": {
      const res = await fetch("https://api.hubapi.com/oauth/v1/token", {
        method: "POST",
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token,
          client_id: crmConfig.client_id,
          client_secret: crmConfig.client_secret,
        }),
      });

      if (!res.ok) {
        const errorText = await res.text().catch(() => "Unknown error");
        throw new Error(
          `Failed to refresh HubSpot access token: ${res.status} ${res.statusText}. ${errorText}`
        );
      }

      const parsed = await res.json().catch((error) => {
        throw new Error(`Failed to parse HubSpot token response: ${error.message}`);
      });

      // Validate required fields
      if (!parsed.access_token || typeof parsed.access_token !== "string") {
        throw new Error("Invalid HubSpot token response: missing or invalid access_token");
      }

      if (!parsed.refresh_token || typeof parsed.refresh_token !== "string") {
        throw new Error("Invalid HubSpot token response: missing or invalid refresh_token");
      }

      if (!parsed.expires_in || typeof parsed.expires_in !== "number" || parsed.expires_in <= 0) {
        throw new Error("Invalid HubSpot token response: missing or invalid expires_in");
      }

      // Only update DB when validation passes
      await db<TenantCrmConfig>("tenant_crm_config")
        .where("id", connection.id)
        .update({
          access_token: encrypt(db, parsed.access_token),
          refresh_token: encrypt(db, parsed.refresh_token),
          expires_at: new Date(Date.now() + parsed.expires_in * 1000),
          updated_at: new Date(),
        });

      return parsed.access_token;
    }
    default:
      throw new Error("Unsupported CRM provider");
  }
};

export default refreshAccessToken;

import { DecryptedTenantCrmConfig, initDao, knex } from "@boost/db";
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
    case "hubspot":
      const res = await fetch("https://api.hubapi.com/oauth/v1/token", {
        method: "POST",
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token,
          client_id: crmConfig.client_id,
          client_secret: crmConfig.client_secret,
        }),
      });
      const parsed = await res.json();

      await db<TenantCrmConfig>("tenant_crm_config")
        .where("id", connection.id)
        .update({
          access_token: parsed.access_token,
          refresh_token: parsed.refresh_token,
          expires_at: new Date(Date.now() + parsed.expires_in * 1000),
          updated_at: new Date(),
        });
      return parsed.access_token;
    default:
      throw new Error("Unsupported CRM provider");
  }
};

export default refreshAccessToken;

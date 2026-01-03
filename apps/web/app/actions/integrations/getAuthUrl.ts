"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import getReturnUrl from "services/integrations/getReturnUrl";
import { buildState } from "services/integrations/state";

export async function getAuthUrl(providerName: string, tenantSlug: string) {
  const session = await auth();
  return safeAction(
    async () => {
      if (!session) {
        return AppError.unauthorized();
      }
      const db = knex();
      const dao = initDao(db);
      const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
      if (!tenant) {
        throw new Error("Tenant not found");
      }
      const openfga = new OpenFgaDao();
      const allowed = await openfga.check({
        user: user(session.user.id),
        relation: "owner",
        object: obj("tenant", tenant.id),
      });
      if (!allowed) {
        return AppError.forbidden("Only the Owner of the organization can configure Monday.com", {
          safeMessage: "Only the Owner of the organization can configure Monday.com",
        });
      }
      const crmConfig = await dao.integrations.getProviderByName(providerName);
      if (!crmConfig) {
        return AppError.notFound(`${providerName} CRM provider not configured`, {
          safeMessage: `${providerName} CRM provider not configured`,
        });
      }

      const authUrl = new URL(crmConfig.oauth_url);
      const returnUrl = getReturnUrl(tenantSlug);
      authUrl.searchParams.set("client_id", crmConfig.client_id);
      authUrl.searchParams.set("redirect_uri", crmConfig.redirect_url);
      authUrl.searchParams.set("state", buildState(tenant.id, returnUrl));
      return authUrl.toString();
    },
    { session, metricName: `action.integrations.${providerName}.getAuthUrl` }
  );
}

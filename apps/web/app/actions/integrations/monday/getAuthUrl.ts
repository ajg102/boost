"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { buildMondayAuthorizeUrl } from "services/integrations/monday/buildAuthUrl";
import getRedirectUri from "services/integrations/monday/getRedirectUri";

export async function getAuthUrl(tenantSlug: string) {
  const session = await auth();
  return safeAction(
    async () => {
      if (!session) {
        return AppError.unauthorized();
      }
      const dao = initDao(knex());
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
      const authUrl = buildMondayAuthorizeUrl({ tenantId: tenant.id, returnUrl: getRedirectUri() });
      return authUrl;
    },
    { session, metricName: "action.integrations.monday.getAuthUrl" }
  );
}

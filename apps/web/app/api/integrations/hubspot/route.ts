import { appEnvSchema } from "@boost/config/web";
import { encrypt, initDao, knex } from "@boost/db";
import { TenantCrmConfig } from "@boost/types";
import handleNextRedirect from "models/error/handleNextRedirect";
import { redirect } from "next/navigation";
import { NextRequest } from "next/server";
import { handleOauthError } from "services/integrations/handleOAuthError";
import { verifyState } from "services/integrations/state";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const state = searchParams.get("state");
    if (!state) {
      throw new Error("No state provided");
    }
    const verifiedState = verifyState(state);
    if (!verifiedState) {
      throw new Error("Invalid state");
    }
    const code = searchParams.get("code");
    if (!code) {
      return handleOauthError(verifiedState.returnUrl, "No code provided");
    }

    const db = knex();
    const dao = initDao(db);
    const tenant = await dao.tenant.getTenantById(verifiedState.tenantId);
    if (!tenant) {
      return handleOauthError(verifiedState.returnUrl, "Tenant not found");
    }
    const crmConfig = await dao.integrations.getProviderByName("hubspot");
    if (!crmConfig) {
      return handleOauthError(verifiedState.returnUrl, "Hubspot CRM provider not found");
    }
    const res = await fetch("https://api.hubapi.com/oauth/v1/token", {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      method: "POST",
      body: new URLSearchParams({
        code,
        client_id: crmConfig.client_id,
        client_secret: crmConfig.client_secret,
        redirect_uri: crmConfig.redirect_url,
        grant_type: "authorization_code",
      }),
    });

    const parsed = await res.json();

    await db<TenantCrmConfig>("tenant_crm_config")
      .insert({
        tenant_id: tenant.id,
        crm_provider_id: crmConfig.id,
        access_token: encrypt(db, parsed.access_token),
        refresh_token: encrypt(db, parsed.refresh_token),
        expires_at: new Date(Date.now() + parsed.expires_in * 1000),
        state: "active",
        created_at: new Date(),
      })
      .onConflict(["tenant_id", "crm_provider_id"])
      .merge({
        access_token: encrypt(db, parsed.access_token),
        refresh_token: encrypt(db, parsed.refresh_token),
        expires_at: new Date(Date.now() + parsed.expires_in * 1000),
        state: "active",
        updated_at: new Date(),
      });

    const url = new URL(verifiedState.returnUrl);
    url.searchParams.set("tab", "connections");
    url.searchParams.set("success", "true");
    return redirect(url.toString());
  } catch (e) {
    const { isRedirect, error } = await handleNextRedirect(e);
    if (isRedirect) {
      throw error;
    }
    const protocol = appEnvSchema.APP_ENV !== "local" ? "https:" : "http:";
    const port = appEnvSchema.APP_ENV !== "local" ? "" : ":3000";
    return handleOauthError(
      `${protocol}//${appEnvSchema.NEXT_PUBLIC_APEX_DOMAIN}${port}/error`,
      e instanceof Error ? e.message : "Unknown error"
    );
  }
}

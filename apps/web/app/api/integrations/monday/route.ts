import { initDao, knex } from "@boost/db";
import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { NextRequest } from "next/server";
import getRedirectUri from "services/integrations/monday/getRedirectUri";

function verifyState(state: string, secret: string) {
  const [bPayload, bSig] = state.split(".");
  if (!bPayload || !bSig) throw new Error("Malformed state");
  // Decode the base64url payload to get the original Buffer
  const payload = Buffer.from(bPayload.replace(/-/g, "+").replace(/_/g, "/"), "base64");
  const expected = crypto.createHmac("sha256", secret).update(payload).digest();
  const ok = crypto.timingSafeEqual(
    Buffer.from(bSig.replace(/-/g, "+").replace(/_/g, "/"), "base64"),
    expected
  );
  if (!ok) throw new Error("Invalid state signature");
  const json = JSON.parse(payload.toString("utf8"));

  // Basic replay/expiry checks (e.g., 10 min)
  if (Date.now() - json.ts > 10 * 60 * 1000) throw new Error("State expired");
  return json as { tenantId: string; returnUrl?: string; nonce: string; ts: number };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  if (!code) {
    return new Response("No code provided", { status: 400 });
  }
  const state = searchParams.get("state");
  if (!state) {
    return new Response("No state provided", { status: 400 });
  }
  const verifiedState = verifyState(state, process.env.MONDAY_SIGNING_SECRET || "");
  if (!verifiedState) {
    return new Response("Invalid state", { status: 400 });
  }
  const dao = initDao(knex());
  const tenant = await dao.tenant.getTenantById(verifiedState.tenantId);
  if (!tenant) {
    return new Response("Tenant not found", { status: 400 });
  }
  const res = await fetch("https://auth.monday.com/oauth2/token", {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    method: "POST",
    body: new URLSearchParams({
      code,
      client_id: process.env.MONDAY_CLIENT_ID || "",
      client_secret: process.env.MONDAY_CLIENT_SECRET || "",
      redirect_uri: getRedirectUri(),
    }),
  });

  const parsed = await res.json();
  const db = knex();
  await db("tenant_settings")
    .insert({
      tenant_id: verifiedState.tenantId,
      key: "crm.monday.credentials",
      value: parsed,
    })
    .onConflict(["tenant_id", "key"])
    .merge({ value: parsed });
  // refresh the tenant dashboard settings cache
  revalidatePath(`/t/${tenant.slug}/dashboard`, "layout");
  return redirect("/integration");
}

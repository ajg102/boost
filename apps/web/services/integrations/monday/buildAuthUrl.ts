import crypto from "crypto";
import getRedirectUri from "./getRedirectUri";

function base64url(b: Buffer) {
  return b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function sign(data: object, secret: string) {
  const payload = Buffer.from(JSON.stringify(data));
  const sig = crypto.createHmac("sha256", secret).update(payload).digest();
  return `${base64url(payload)}.${base64url(sig)}`;
}

export function buildMondayAuthorizeUrl({
  tenantId,
  returnUrl,
}: {
  tenantId: string;
  returnUrl?: string;
}) {
  const state = sign(
    { tenantId, returnUrl, nonce: crypto.randomBytes(16).toString("hex"), ts: Date.now() },
    process.env.MONDAY_SIGNING_SECRET || ""
  );

  const params = new URLSearchParams({
    client_id: process.env.MONDAY_CLIENT_ID!,
    redirect_uri: getRedirectUri(),
    state,
  });

  return `https://auth.monday.com/oauth2/authorize?${params.toString()}`;
}

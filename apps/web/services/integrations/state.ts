import crypto from "crypto";

const secret = process.env.JWT_SECRET;

function base64url(b: Buffer) {
  return b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function sign(data: object) {
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }
  const payload = Buffer.from(JSON.stringify(data));
  const sig = crypto.createHmac("sha256", secret).update(payload).digest();
  return `${base64url(payload)}.${base64url(sig)}`;
}

export function verifyState(state: string) {
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }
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
  return json as { tenantId: string; returnUrl: string; nonce: string; ts: number };
}

export function buildState(tenantId: string, returnUrl: string) {
  // TODO: validate returnUrl is a valid URL
  return sign({
    tenantId,
    returnUrl,
    nonce: crypto.randomBytes(16).toString("hex"),
    ts: Date.now(),
  });
}

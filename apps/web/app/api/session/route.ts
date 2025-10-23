// app/api/session/route.ts
import { knex } from "@boost/db";
import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const ANONYMOUS_COOKIE_NAME = "boost_anonymous_id";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; /**
 * Selects the session cookie name appropriate for the request protocol.
 *
 * @param req - The incoming request whose URL protocol determines whether a secure cookie name is required
 * @returns The cookie name to use: `__Secure-authjs.session-token` when the request is HTTPS, otherwise `authjs.session-token`
 */

function cookieName(req: NextRequest) {
  const https = req.nextUrl.protocol === "https:";
  return https ? "__Secure-authjs.session-token" : "authjs.session-token";
}
/**
 * Build cookie option flags for session cookies based on the request protocol.
 *
 * The returned options set HttpOnly, SameSite to "lax", path to "/", and maxAge to the configured session lifetime.
 *
 * @param req - The incoming NextRequest whose URL protocol determines the `secure` flag (HTTPS => `secure: true`)
 * @returns An object with cookie options: `httpOnly: true`, `sameSite: "lax"`, `secure` (true when request is HTTPS), `path: "/"`, and `maxAge` in seconds
 */
function cookieOpts(req: NextRequest) {
  const https = req.nextUrl.protocol === "https:";
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: https,
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  };
}

/**
 * Create or refresh a session for an anonymous account and ensure the browser cookie matches the stored session token.
 *
 * Validates the anonymous ID cookie, looks up the corresponding anonymous account, upserts a session row (update if a session with the token exists, otherwise replace any existing sessions for the user and insert a new one), sets or refreshes the session cookie, and sets Cache-Control to "no-store".
 *
 * @returns A NextResponse containing `{ ok: true }` on success, or a JSON error object with status `400` when the anonymous id cookie is missing or `409` when no anonymous account is found.
 */
export async function POST(req: NextRequest) {
  const jar = await cookies();
  const anonId = jar.get(ANONYMOUS_COOKIE_NAME)?.value;
  if (!anonId) return NextResponse.json({ error: "missing anon id" }, { status: 400 });

  // 1) Find the anonymous account to get the user_id
  const acc = await knex("account")
    .where({ provider: "anonymous", provider_account_id: anonId })
    .first();
  if (!acc) return NextResponse.json({ error: "no account yet" }, { status: 409 });

  // 2) Prefer the token already in the cookie (e.g., set by NextAuth)
  const name = cookieName(req);
  let token = jar.get(name)?.value ?? null;

  // If no cookie token exists, mint our own and set it on the response
  const minted = !token;
  if (!token) token = randomBytes(32).toString("hex");

  const expires = new Date(Date.now() + MAX_AGE_SECONDS * 1000);

  // 3) Upsert the session so DB matches the cookie token
  // Try to find by token first (in case cookie came from NextAuth’s callback)
  const existingByToken = await knex("session").where({ session_token: token }).first();

  if (existingByToken) {
    await knex("session")
      .where({ session_token: token })
      .update({
        user_id: acc.user_id,
        expires,
        ip_address: req.headers.get("x-forwarded-for"),
        user_agent: req.headers.get("user-agent"),
        last_seen_at: knex.fn.now(),
      });
  } else {
    // Optional: keep one active session per user by replacing any previous rows
    await knex("session").where({ user_id: acc.user_id }).delete();

    await knex("session").insert({
      user_id: acc.user_id,
      session_token: token,
      expires,
      ip_address: req.headers.get("x-forwarded-for"),
      user_agent: req.headers.get("user-agent"),
      attrs_json: { anonymous: true },
    });
  }

  // 4) Ensure the browser has the same token we stored in DB
  const res = NextResponse.json({ ok: true });
  // Set/refresh cookie if we minted a new one OR you want to refresh expiry anyway
  if (minted) {
    res.cookies.set(name, token, cookieOpts(req));
  } else {
    // Optional: refresh expiry on existing cookie
    res.cookies.set(name, token, cookieOpts(req));
  }
  res.headers.set("Cache-Control", "no-store");
  return res;
}
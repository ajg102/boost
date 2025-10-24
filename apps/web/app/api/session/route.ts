import { knex } from "@boost/db";
import { signIn } from "auth";
import { ANON_COOKIE_MAX_AGE_SECONDS, ANONYMOUS_COOKIE_NAME } from "lib/auth/session";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const jar = await cookies();
  let anonId = jar.get(ANONYMOUS_COOKIE_NAME)?.value;

  if (!anonId) {
    anonId = crypto.randomUUID();
  }

  // Create our response first
  const res = NextResponse.json({ ok: true });
  res.headers.set("Cache-Control", "no-store");

  // Set the anonymous cookie
  res.cookies.set(ANONYMOUS_COOKIE_NAME, anonId, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: ANON_COOKIE_MAX_AGE_SECONDS,
  });

  // Use NextAuth signIn directly - this should set session cookies on the response
  await signIn("anonymous", {
    anonId,
    redirect: false,
  });

  // The signIn function should have set the session cookies on the response
  // We need to copy them to our response so the middleware can access them
  const cookieJar = await cookies();
  const sessionToken =
    cookieJar.get("authjs.session-token")?.value ||
    cookieJar.get("__Secure-authjs.session-token")?.value;

  if (sessionToken) {
    // Get the existing anonymous user
    const account = await knex("account")
      .where({ provider: "anonymous", provider_account_id: anonId })
      .first();

    if (!account) {
      return res;
    }

    // Create session in database with all required fields
    const expires = new Date(Date.now() + 60 * 60 * 24 * 365 * 1000); // 1 year
    await knex("session").insert({
      session_token: sessionToken,
      user_id: account.user_id,
      expires,
      ip_address: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip"),
      user_agent: req.headers.get("user-agent"),
      attrs_json: { anonymous: true },
      created_at: new Date(),
      last_seen_at: new Date(),
    });

    // Set the session cookie on our response so middleware can copy it
    const cookieName =
      req.nextUrl.protocol === "https:" ? "__Secure-authjs.session-token" : "authjs.session-token";

    res.cookies.set(cookieName, sessionToken, {
      httpOnly: true,
      secure: req.nextUrl.protocol === "https:",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365, // 1 year
    });
  } else {
    console.log("No session token found in cookies");
  }

  return res;
}

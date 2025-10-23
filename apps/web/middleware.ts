import { NextRequest, NextResponse } from "next/server";

import {
  ANON_COOKIE_MAX_AGE_SECONDS,
  ANONYMOUS_COOKIE_NAME,
  resolveSessionCookieName,
  sessionCookieOptions,
  SESSION_COOKIE_NAMES,
} from "lib/auth/session";

const PUBLIC_FILE = /\.(.*)$/;

function parseCookieHeader(header: string | null | undefined) {
  const jar = new Map<string, string>();
  if (!header) return jar;
  const parts = header.split(/;\s*/);
  for (const part of parts) {
    if (!part) continue;
    const eqIndex = part.indexOf("=");
    if (eqIndex === -1) continue;
    const name = part.slice(0, eqIndex).trim();
    const value = part.slice(eqIndex + 1);
    if (!name) continue;
    jar.set(name, value);
  }
  return jar;
}

function serializeCookies(jar: Map<string, string>) {
  return Array.from(jar.entries())
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
}

function collectSetCookies(headers: Headers, jar?: Map<string, string>) {
  // @ts-expect-error - `getSetCookie` is available in the runtime but not typed
  const values: string[] = typeof headers.getSetCookie === "function" ? headers.getSetCookie() : [];
  if (values.length > 0) {
    if (jar) {
      for (const entry of values) {
        const [pair] = entry.split(";", 1);
        if (!pair) continue;
        const eqIndex = pair.indexOf("=");
        if (eqIndex === -1) continue;
        const name = pair.slice(0, eqIndex).trim();
        const value = pair.slice(eqIndex + 1);
        if (!name) continue;
        jar.set(name, value);
      }
    }
    return values;
  }
  const header = headers.get("set-cookie");
  if (!header) return [];
  const entries = header.split(/,(?=[^;=]+?=)/);
  if (jar) {
    for (const entry of entries) {
      const [pair] = entry.split(";", 1);
      if (!pair) continue;
      const eqIndex = pair.indexOf("=");
      if (eqIndex === -1) continue;
      const name = pair.slice(0, eqIndex).trim();
      const value = pair.slice(eqIndex + 1);
      if (!name) continue;
      jar.set(name, value);
    }
  }
  return entries;
}

function appendForwardedCookies(res: NextResponse, cookies: string[]) {
  for (const value of cookies) {
    res.headers.append("set-cookie", value);
  }
}

function hasSessionCookie(jar: Map<string, string>) {
  return SESSION_COOKIE_NAMES.some((name) => jar.has(name));
}

function buildHeaders(jar: Map<string, string>, req: NextRequest) {
  const cookieHeader = serializeCookies(jar);
  const headers: Record<string, string> = {};
  if (cookieHeader) headers.cookie = cookieHeader;
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) headers["x-forwarded-for"] = forwardedFor;
  const userAgent = req.headers.get("user-agent");
  if (userAgent) headers["user-agent"] = userAgent;
  return headers;
}

export async function middleware(req: NextRequest) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return NextResponse.next();
  }

  const { pathname } = req.nextUrl;
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico" ||
    PUBLIC_FILE.test(pathname)
  ) {
    return NextResponse.next();
  }

  const response = NextResponse.next();
  const incomingCookies = parseCookieHeader(req.headers.get("cookie"));

  let anonId = incomingCookies.get(ANONYMOUS_COOKIE_NAME) ?? null;
  if (!anonId) {
    anonId = globalThis.crypto.randomUUID();
    response.cookies.set(ANONYMOUS_COOKIE_NAME, anonId, {
      path: "/",
      sameSite: "lax",
      maxAge: ANON_COOKIE_MAX_AGE_SECONDS,
      httpOnly: false,
    });
    incomingCookies.set(ANONYMOUS_COOKIE_NAME, anonId);
  }

  if (hasSessionCookie(incomingCookies)) {
    return response;
  }

  const origin = req.nextUrl.origin;
  const forwardedCookies: string[] = [];
  const jar = incomingCookies;

  try {
    // Step 1: fetch CSRF token so we can call the credentials callback
    const csrfRes = await fetch(`${origin}/api/auth/csrf`, {
      method: "GET",
      headers: buildHeaders(jar, req),
      cache: "no-store",
    });
    forwardedCookies.push(...collectSetCookies(csrfRes.headers, jar));
    const csrfData = csrfRes.ok ? await csrfRes.json().catch(() => null) : null;
    const csrfToken = csrfData?.csrfToken;
    if (!csrfRes.ok || !csrfToken) {
      appendForwardedCookies(response, forwardedCookies);
      return response;
    }

    // Step 2: trigger the anonymous credentials callback to ensure a session exists
    jar.set(ANONYMOUS_COOKIE_NAME, anonId);
    const callbackHeaders = buildHeaders(jar, req);
    callbackHeaders["content-type"] = "application/x-www-form-urlencoded";
    callbackHeaders["x-auth-return-redirect"] = "1";
    const callbackRes = await fetch(`${origin}/api/auth/callback/anonymous`, {
      method: "POST",
      headers: callbackHeaders,
      body: new URLSearchParams({
        anonId,
        csrfToken,
        callbackUrl: `${origin}${pathname}${req.nextUrl.search}`,
      }),
      cache: "no-store",
    });
    forwardedCookies.push(...collectSetCookies(callbackRes.headers, jar));
    if (!callbackRes.ok) {
      appendForwardedCookies(response, forwardedCookies);
      return response;
    }

    // Step 3: refresh the session token to line up NextAuth and our database
    const sessionRes = await fetch(`${origin}/api/session`, {
      method: "POST",
      headers: buildHeaders(jar, req),
      cache: "no-store",
    });
    forwardedCookies.push(...collectSetCookies(sessionRes.headers, jar));
    const sessionData = sessionRes.ok ? await sessionRes.json().catch(() => null) : null;

    const cookieName = sessionData?.cookieName ?? resolveSessionCookieName(req);
    const token = sessionData?.token ?? jar.get(cookieName);
    if (token) {
      response.cookies.set(cookieName, token, sessionCookieOptions(req));
      const prefix = `${cookieName}=`;
      for (let i = forwardedCookies.length - 1; i >= 0; i -= 1) {
        if (forwardedCookies[i].startsWith(prefix)) {
          forwardedCookies.splice(i, 1);
        }
      }
    }
  } catch (error) {
    // swallow errors to avoid breaking the request; cookies (if any) are still forwarded below
  }

  appendForwardedCookies(response, forwardedCookies);
  return response;
}

export const config = {
  matcher: ["/((?!api/|_next/|favicon.ico).*)"],
};

import { auth } from "auth";
import { NextResponse } from "next/server";

import { ANON_COOKIE_MAX_AGE_SECONDS, ANONYMOUS_COOKIE_NAME } from "lib/auth/session";

const PUBLIC_FILE = /\.(.*)$/;

function serializeCookies(jar: Map<string, string>) {
  return Array.from(jar.entries())
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
}

function appendSetCookies(source: Headers, target: NextResponse) {
  const header = source.get("set-cookie");
  if (!header) return;

  for (const value of header.split(/,(?=[^;=]+?=)/)) {
    if (value) {
      target.headers.append("set-cookie", value);
    }
  }
}

const middleware = auth(async (req) => {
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
  const jar = new Map(req.cookies.getAll().map(({ name, value }) => [name, value]));

  let anonId = jar.get(ANONYMOUS_COOKIE_NAME);
  if (!anonId) {
    anonId = crypto.randomUUID();
    jar.set(ANONYMOUS_COOKIE_NAME, anonId);
    response.cookies.set(ANONYMOUS_COOKIE_NAME, anonId, {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: ANON_COOKIE_MAX_AGE_SECONDS,
    });
  }

  if (req.auth) {
    return response;
  }

  const headers = new Headers();
  const cookieHeader = serializeCookies(jar);
  if (cookieHeader) {
    headers.set("cookie", cookieHeader);
  }

  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) {
    headers.set("x-forwarded-for", forwardedFor);
  }

  const userAgent = req.headers.get("user-agent");
  if (userAgent) {
    headers.set("user-agent", userAgent);
  }

  try {
    const sessionRes = await fetch(new URL("/api/session", req.nextUrl.origin), {
      method: "POST",
      headers,
      cache: "no-store",
    });

    if (sessionRes.ok) {
      appendSetCookies(sessionRes.headers, response);
    }
  } catch {
    // Ignore errors to avoid breaking the request pipeline
  }

  return response;
});

export default middleware;

export const config = {
  matcher: ["/((?!api/|_next/|favicon.ico).*)"],
};

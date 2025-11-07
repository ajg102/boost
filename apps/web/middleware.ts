import { logger } from "@boost/logger";
import { auth } from "auth";
import { getBaseUrl, resolveHost, UnknownHostError } from "lib/host";
import { NextRequest, NextResponse } from "next/server";
import { v4 } from "uuid";

const isMaintenanceMode = process.env.GLOBAL_APP_DISABLED === "true";

/**
 * Adds CORS headers to a NextResponse, allowing requests from subdomains to the apex domain.
 * If the Origin header matches a subdomain of the same apex, it echoes back the Origin.
 * Otherwise, it uses the base URL (apex domain).
 */
function addCorsHeaders(req: NextRequest, response: NextResponse): NextResponse {
  const origin = req.headers.get("origin");

  // If there's an Origin header, check if it's from a subdomain of the same apex
  if (origin) {
    try {
      const resolved = resolveHost(req);
      const originUrl = new URL(origin);
      const originHost = originUrl.host.toLowerCase();
      const apexHost = resolved.apex.toLowerCase();

      // Remove port from comparison if present (for localhost:3000, lvh.me:3000 cases)
      const originHostNoPort = originHost.split(":")[0];
      const apexHostNoPort = apexHost.split(":")[0];

      // Check if the origin is from the same apex (either apex itself or a subdomain)
      // Match exact apex or subdomain.apex pattern
      if (
        originHost === apexHost ||
        originHostNoPort === apexHostNoPort ||
        originHostNoPort.endsWith("." + apexHostNoPort)
      ) {
        // Echo back the origin to allow the cross-origin request
        response.headers.set("Access-Control-Allow-Origin", origin);
        response.headers.set("Access-Control-Allow-Credentials", "true");
      } else {
        // Fallback to base URL for other origins
        response.headers.set("Access-Control-Allow-Origin", getBaseUrl());
        response.headers.set("Access-Control-Allow-Credentials", "true");
      }
    } catch (e) {
      // If host resolution fails, use base URL as fallback
      response.headers.set("Access-Control-Allow-Origin", getBaseUrl());
      response.headers.set("Access-Control-Allow-Credentials", "true");
    }
  } else {
    // No origin header (same-origin request), use base URL
    response.headers.set("Access-Control-Allow-Origin", getBaseUrl());
    response.headers.set("Access-Control-Allow-Credentials", "true");
  }

  response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS, PATCH");
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Requested-With"
  );
  return response;
}

/**
 * Controls routing, authentication, and maintenance behavior by resolving host context and session state.
 *
 * Uses the resolved host (apex vs subdomain and tenant slug), the request pathname, and the current session
 * to decide whether to allow the request, rewrite it to tenant or bootstrap routes, or redirect to
 * maintenance or authentication pages.
 *
 * @returns A NextResponse that either allows the request (`NextResponse.next()`), redirects to maintenance or
 * auth/bootstrap pages, or rewrites the request to tenant-scoped routes or the not-found page based on
 * maintenance mode, public/bypass paths, host resolution, and session presence.
 */
export default async function middleware(req: NextRequest) {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    const response = new NextResponse(null, { status: 200 });
    return addCorsHeaders(req, response);
  }

  const requestId = v4();
  const { pathname } = req.nextUrl;

  let resolved: ReturnType<typeof resolveHost>;
  try {
    resolved = resolveHost(req);
  } catch (e) {
    if (e instanceof UnknownHostError) {
      // Gracefully fall back: pass through (or 308 to your apex if you prefer)
      logger.warn({ where: "middleware:unknown-host", host: e.host, requestId });
      return addCorsHeaders(req, NextResponse.next());
    }
    throw e;
  }
  logger.debug({ where: "middleware:start", host: resolved.host, path: pathname, requestId });

  // --- Maintenance handling ---
  if (pathname.startsWith("/maintenance")) {
    logger.debug({ where: "middleware:maintenance", requestId });
    if (isMaintenanceMode) return addCorsHeaders(req, NextResponse.next());
    return addCorsHeaders(req, NextResponse.rewrite(new URL("/not-found", resolved.origin)));
  }
  if (isMaintenanceMode) {
    return addCorsHeaders(req, NextResponse.redirect(new URL("/maintenance", resolved.origin)));
  }

  // canonicalize www.* → apex
  if (!resolved.isApex && resolved.subdomain.split(".")[0] === "www") {
    const u = new URL(
      `${resolved.pathname}${req.nextUrl.search}`,
      `${req.nextUrl.protocol}//${resolved.apex}`
    );
    return addCorsHeaders(req, NextResponse.redirect(u, 308));
  }

  // --- Public / bypass paths ---
  if (
    (pathname.startsWith("/api/auth") || pathname.startsWith("/auth")) &&
    !pathname.startsWith("/auth/account")
  ) {
    logger.debug({ where: "middleware:api-auth", requestId });
    return addCorsHeaders(req, NextResponse.next());
  }
  if (pathname.startsWith("/admin")) {
    logger.debug({ where: "middleware:admin", requestId });
    return addCorsHeaders(req, NextResponse.next());
  }

  // --- Get session once ---
  const session = await auth();
  const hasSession = Boolean(session);
  logger.debug({ where: "middleware:session", requestId, hasSession });

  // SUBDOMAIN
  if (!resolved.isApex && resolved.tenantSlug) {
    // 1) Unauthed → redirect to bootstrap on apex (not rewrite, so browser URL changes)
    if (!hasSession && !resolved.pathname.startsWith("/auth/bootstrap")) {
      const apexUrl = `${resolved.protocol}//${resolved.apex}`;
      const u = new URL("/auth/bootstrap", apexUrl);
      u.searchParams.set("redirectTo", resolved.href);
      logger.debug({ where: "subdomain:redirect->bootstrap", to: u.toString(), requestId });
      return addCorsHeaders(req, NextResponse.redirect(u));
    }

    if (hasSession && pathname.startsWith("/auth")) {
      const apexUrl = new URL(pathname, `${req.nextUrl.protocol}//${resolved.apex}`);
      apexUrl.search = req.nextUrl.search;
      logger.debug({
        where: "subdomain:authed:redirect-auth->apex",
        to: apexUrl.toString(),
        requestId,
      });
      return addCorsHeaders(req, NextResponse.redirect(apexUrl));
    }

    // 2) Authed (or already on /auth) → map to /t/[tenant]/** via REWRITE
    if (!resolved.pathname.startsWith("/t/")) {
      const u = new URL(
        `/t/${resolved.tenantSlug}${resolved.pathname === "/" ? "" : resolved.pathname}`,
        resolved.origin
      );
      resolved.searchParams.forEach((v, k) => u.searchParams.set(k, v));
      logger.debug({ where: "subdomain:rewrite->tenant", to: u.toString(), requestId });
      return addCorsHeaders(req, NextResponse.rewrite(u));
    }
    return addCorsHeaders(req, NextResponse.next());
  }

  // APEX
  if (resolved.isApex && !hasSession && !pathname.startsWith("/auth/bootstrap")) {
    const u = new URL("/auth/bootstrap", resolved.origin);
    u.searchParams.set("redirectTo", resolved.href);
    logger.debug({ where: "apex:redirect->bootstrap", to: u.toString(), requestId });
    return addCorsHeaders(req, NextResponse.redirect(u));
  }

  return addCorsHeaders(req, NextResponse.next());
}

export const config = {
  matcher: [
    // Run on all routes including API, skip Next internals, static assets
    "/((?!_next/|static/|assets/|favicon\\.ico|robots\\.txt|sitemap\\.xml|manifest\\.json|site\\.webmanifest|apple-touch-icon\\.png|android-chrome-.*|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|avif|css|js|mjs|map|txt|woff2?|ttf|eot|pdf|mp4|webm)$).*)",
  ],
  runtime: "nodejs",
};

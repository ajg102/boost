import { logger } from "@boost/logger";
import { auth } from "auth";
import { resolveHost, UnknownHostError } from "lib/host";
import { NextRequest, NextResponse } from "next/server";
import { v4 } from "uuid";

const isMaintenanceMode = process.env.GLOBAL_APP_DISABLED === "true";

/**
 * Controls routing, authentication, and maintenance behaviour by resolving host context and session state.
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
  if (req.method === "OPTIONS") return NextResponse.next();
  const requestId = v4();
  const { pathname } = req.nextUrl;

  let resolved: ReturnType<typeof resolveHost>;
  try {
    resolved = resolveHost(req);
  } catch (e) {
    if (e instanceof UnknownHostError) {
      // Gracefully fall back: pass through (or 308 to your apex if you prefer)
      logger.warn({ where: "middleware:unknown-host", host: e.host, requestId });
      return NextResponse.next();
    }
    throw e;
  }
  logger.debug({ where: "middleware:start", host: resolved.host, path: pathname, requestId });

  // --- Maintenance handling ---
  if (pathname.startsWith("/maintenance")) {
    logger.debug({ where: "middleware:maintenance", requestId });
    if (isMaintenanceMode) return NextResponse.next();
    return NextResponse.rewrite(new URL("/not-found", resolved.origin));
  }
  if (isMaintenanceMode) {
    return NextResponse.redirect(new URL("/maintenance", resolved.origin));
  }

  // canonicalize www.* → apex
  if (!resolved.isApex && resolved.subdomain.split(".")[0] === "www") {
    const u = new URL(
      `${resolved.pathname}${req.nextUrl.search}`,
      `${req.nextUrl.protocol}//${resolved.apex}`
    );
    return NextResponse.redirect(u, 308);
  }

  // --- Public / bypass paths ---
  if (
    (pathname.startsWith("/api/auth") || pathname.startsWith("/auth")) &&
    !pathname.startsWith("/auth/account")
  ) {
    logger.debug({ where: "middleware:api-auth", requestId });
    return NextResponse.next();
  }
  if (pathname.startsWith("/admin")) {
    logger.debug({ where: "middleware:admin", requestId });
    return NextResponse.next();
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
      return NextResponse.redirect(u);
    }

    if (hasSession && pathname.startsWith("/auth")) {
      const apexUrl = new URL(pathname, `${req.nextUrl.protocol}//${resolved.apex}`);
      apexUrl.search = req.nextUrl.search;
      logger.debug({
        where: "subdomain:authed:redirect-auth->apex",
        to: apexUrl.toString(),
        requestId,
      });
      return NextResponse.redirect(apexUrl);
    }

    // 2) Authed (or already on /auth) → map to /t/[tenant]/** via REWRITE
    if (!resolved.pathname.startsWith("/t/")) {
      const u = new URL(
        `/t/${resolved.tenantSlug}${resolved.pathname === "/" ? "" : resolved.pathname}`,
        resolved.origin
      );
      resolved.searchParams.forEach((v, k) => u.searchParams.set(k, v));
      logger.debug({ where: "subdomain:rewrite->tenant", to: u.toString(), requestId });
      return NextResponse.rewrite(u);
    }
    return NextResponse.next();
  }

  // APEX
  if (resolved.isApex && !hasSession && !pathname.startsWith("/auth/bootstrap")) {
    const u = new URL("/auth/bootstrap", resolved.origin);
    u.searchParams.set("redirectTo", resolved.href);
    logger.debug({ where: "apex:redirect->bootstrap", to: u.toString(), requestId });
    return NextResponse.redirect(u);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Run on "pages", skip API, Next internals, static assets
    "/((?!api/|_next/|static/|assets/|favicon\\.ico|robots\\.txt|sitemap\\.xml|manifest\\.json|site\\.webmanifest|apple-touch-icon\\.png|android-chrome-.*|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|avif|css|js|mjs|map|txt|woff2?|ttf|eot|pdf|mp4|webm)$).*)",
  ],
  runtime: "nodejs",
};

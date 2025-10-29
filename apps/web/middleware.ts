import { logger } from "@boost/logger";
import { auth } from "auth";
import { resolveHost } from "lib/host";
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
  const requestId = v4();
  const { pathname } = req.nextUrl;
  const resolved = resolveHost(req);
  logger.info({ where: "middleware", resolved, requestId });

  // --- Maintenance handling ---
  if (pathname.startsWith("/maintenance")) {
    logger.info({ where: "middleware:maintenance", requestId });
    if (isMaintenanceMode) return NextResponse.next();
    return NextResponse.rewrite(new URL("/not-found", resolved.origin));
  }
  if (isMaintenanceMode) {
    return NextResponse.redirect(new URL("/maintenance", resolved.origin));
  }

  // --- Public / bypass paths ---
  if (
    (pathname.startsWith("/api/auth") || pathname.startsWith("/auth")) &&
    !pathname.startsWith("/auth/account")
  ) {
    logger.info({ where: "middleware:api-auth", requestId });
    return NextResponse.next();
  }
  if (pathname.startsWith("/admin")) {
    logger.info({ where: "middleware:admin", requestId });
    return NextResponse.next();
  }

  // --- Get session once ---
  const session = await auth();
  const hasSession = Boolean(session);
  logger.info({ where: "middleware:session", requestId, hasSession });

  // --- SUBDOMAIN branch ---
  if (!resolved.isApex && resolved.tenantSlug) {
    logger.info({ where: "middleware:subdomain:hasSlug", requestId });
    // 1) If unauthenticated on subdomain, show bootstrap via REWRITE (URL stays on the subdomain)
    if (!hasSession && !pathname.startsWith("/auth")) {
      logger.info({ where: "middleware:subdomain:hasSlug:noAuth", requestId, resolved });
      const url = new URL("/auth/bootstrap", resolved.origin);
      url.searchParams.set("redirectTo", resolved.href);
      logger.info({ where: "middleware:subdomain:hasSlug:redirect", url: url.toString() });
      return NextResponse.redirect(url);
    }

    logger.info({ where: "middleware:subdomain", message: "has auth, checking route prefix" });

    // 2) If authenticated (or already on /auth), map to /t/[tenant]/... via REWRITE
    if (!resolved.pathname.startsWith("/t/")) {
      logger.info({ where: "SUBDOMAIN not on /t/", resolved });
      if (pathname.startsWith("/auth")) {
        // Redirect auth routes from tenant subdomains to apex domain
        const apexUrl = new URL(pathname, `${req.nextUrl.protocol}//${resolved.apex}`);
        apexUrl.search = req.nextUrl.search;
        return NextResponse.redirect(apexUrl);
      }
      const url = new URL(
        `/t/${resolved.tenantSlug}${resolved.pathname === "/" ? "" : resolved.pathname}`,
        resolved.origin
      );
      resolved.searchParams.forEach((value, key) => {
        url.searchParams.set(key, value);
      });
      logger.info({ where: "SUBDOMAIN not on /t/", url: url.toString() });
      return NextResponse.rewrite(url);
    }

    // Already on /t/* — pass through
    logger.info({ where: "middleware:subdomain", message: "has auth, and on /t", resolved });
    return NextResponse.next();
  }

  // --- APEX branch ---
  if (resolved.isApex && !hasSession && !pathname.startsWith("/auth/bootstrap")) {
    const url = new URL("/auth/bootstrap", resolved.origin);
    url.searchParams.set("redirectTo", resolved.href);
    return NextResponse.redirect(url); // redirect OK on apex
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

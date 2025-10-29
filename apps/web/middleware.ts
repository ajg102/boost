import { logger } from "@boost/logger";
import { auth } from "auth";
import { ResolvedHost, resolveHost } from "lib/host";
import { NextRequest, NextResponse } from "next/server";

const isMaintenanceMode = process.env.GLOBAL_APP_DISABLED === "true";

/**
 * Get the correct protocol for URL construction using forwarded headers
 */
function getCorrectProtocol(req: NextRequest): string {
  const forwardedProto = req.headers.get("x-forwarded-proto");
  return forwardedProto ? `${forwardedProto}:` : "https:";
}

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
  const { pathname } = req.nextUrl;

  // Log comprehensive request details for debugging
  console.log("=== MIDDLEWARE REQUEST DEBUG ===");
  console.log("URL:", req.url);
  console.log("Pathname:", pathname);
  console.log("Method:", req.method);
  console.log("Headers:");
  req.headers.forEach((value, key) => {
    console.log(`  ${key}: ${value}`);
  });
  console.log("NextUrl:", {
    href: req.nextUrl.href,
    origin: req.nextUrl.origin,
    protocol: req.nextUrl.protocol,
    host: req.nextUrl.host,
    hostname: req.nextUrl.hostname,
    port: req.nextUrl.port,
    pathname: req.nextUrl.pathname,
    search: req.nextUrl.search,
    searchParams: Object.fromEntries(req.nextUrl.searchParams.entries()),
  });
  console.log("=== END MIDDLEWARE DEBUG ===");

  let resolved: ResolvedHost;
  try {
    resolved = resolveHost(req);
  } catch (error) {
    // If host resolution fails, log the error and handle gracefully
    console.error("Middleware host resolution failed:", error);

    // For internal ALB requests or other unknown hosts, just pass through
    const host = req.headers.get("host") || "";
    if (host.includes(".elb.amazonaws.com") || host.includes(".internal")) {
      return NextResponse.next();
    }

    // For other unknown hosts, redirect to a safe default
    const protocol = getCorrectProtocol(req);
    const fallbackUrl = new URL(
      "/not-found",
      `${protocol}//${req.headers.get("host") || "localhost:3000"}`
    );
    return NextResponse.redirect(fallbackUrl);
  }
  logger.info({ where: "middleware", resolved });

  // --- Maintenance handling ---
  if (pathname.startsWith("/maintenance")) {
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
    return NextResponse.next();
  }
  if (pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  // --- Get session once ---
  const session = await auth();
  const hasSession = Boolean(session);
  // --- SUBDOMAIN branch ---
  if (!resolved.isApex && resolved.tenantSlug) {
    logger.info({ where: "SUBDOMAIN branch", resolved });
    // 1) If unauthenticated on subdomain, show bootstrap via REWRITE (URL stays on the subdomain)
    if (!hasSession && !pathname.startsWith("/auth")) {
      const url = new URL("/auth/bootstrap", resolved.origin);
      url.searchParams.set("redirectTo", resolved.href);
      return NextResponse.rewrite(url);
    }

    // 2) If authenticated (or already on /auth), map to /t/[tenant]/... via REWRITE
    if (!resolved.pathname.startsWith("/t/")) {
      logger.info({ where: "pathname does not start with /t/", pathname, resolved });
      if (pathname.startsWith("/auth")) {
        // Redirect auth routes from tenant subdomains to apex domain
        const protocol = getCorrectProtocol(req);
        const apexUrl = new URL(pathname, `${protocol}//${resolved.apex}`);
        apexUrl.search = req.nextUrl.search;
        return NextResponse.redirect(apexUrl);
      }
      const url = new URL(
        `/t/${resolved.tenantSlug}${resolved.pathname === "/" ? "" : resolved.pathname}`,
        resolved.origin
      );
      logger.info({ where: "SUBDOMAIN branch", url });
      resolved.searchParams.forEach((value, key) => {
        url.searchParams.set(key, value);
      });
      return NextResponse.rewrite(url);
    }

    // Already on /t/* — pass through
    logger.info({ where: "SUBDOMAIN branch already on /t/*", resolved });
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

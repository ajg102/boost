import { auth } from "auth";
import { NextRequest, NextResponse } from "next/server";

const isMaintenanceMode = process.env.GLOBAL_APP_DISABLED === "true";

/**
 * Applies routing and access control for each incoming request, handling maintenance pages, public/auth bootstrap routes, admin passthroughs, and authentication redirects.
 *
 * @param req - The incoming Next.js request
 * @returns A NextResponse that either allows the request to proceed, rewrites it to "/not-found", or redirects the client (to "/maintenance" or "/auth/bootstrap" with a `redirectTo` parameter) based on maintenance state, route prefix, and whether a session exists. The function calls `auth()` to determine authentication state when needed.
 */
export default async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/maintenance")) {
    if (isMaintenanceMode) {
      return NextResponse.next();
    }
    return NextResponse.rewrite(new URL("/not-found", req.nextUrl.origin));
  }

  if (isMaintenanceMode) {
    return NextResponse.redirect(new URL("/maintenance", req.nextUrl.origin));
  }

  if (pathname.startsWith("/api/auth") || pathname.startsWith("/auth/bootstrap")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    // placeholder for admin middleware
    return NextResponse.next();
  }

  const session = await auth();
  if (session) {
    return NextResponse.next();
  }

  if (!session && !pathname.startsWith("/auth/bootstrap")) {
    const url = new URL("/auth/bootstrap", req.nextUrl.origin);
    url.searchParams.set("redirectTo", req.nextUrl.href);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/|static/|assets/|favicon.ico|robots.txt|sitemap.xml|manifest.json|site.webmanifest|apple-touch-icon.png|android-chrome-.*|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|avif|css|js|mjs|map|txt|woff2?|ttf|eot|pdf|mp4|webm)$).*)",
  ],
  runtime: "nodejs",
};
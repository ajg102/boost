import { auth } from "auth";
import { NextRequest, NextResponse } from "next/server";

export default async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api/auth") || pathname.startsWith("/api/session")) {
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

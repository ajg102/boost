import { auth } from "auth";
import { ANON_COOKIE_MAX_AGE_SECONDS, ANONYMOUS_COOKIE_NAME } from "lib/auth/session";
import { cookies } from "next/headers";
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

  const jar = await cookies();

  let anonId = jar.get(ANONYMOUS_COOKIE_NAME)?.value ?? crypto.randomUUID();
  jar.set(ANONYMOUS_COOKIE_NAME, anonId, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: ANON_COOKIE_MAX_AGE_SECONDS,
  });

  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) {
    req.headers.set("x-forwarded-for", forwardedFor);
  }

  const userAgent = req.headers.get("user-agent");
  if (userAgent) {
    req.headers.set("user-agent", userAgent);
  }

  try {
    const sessionRes = await fetch(new URL("/api/session", req.nextUrl.origin), {
      method: "POST",
      headers: req.headers,
      cache: "no-store",
    });

    const setCookieHeader = sessionRes.headers.get("set-cookie");

    if (setCookieHeader) {
      // Parse the set-cookie header and set each cookie
      const cookies = setCookieHeader.split(",");
      for (const cookieString of cookies) {
        const trimmedCookie = cookieString.trim();
        const [nameValue] = trimmedCookie.split(";");
        const [name, value] = nameValue.split("=");

        if (name && value) {
          // Parse cookie attributes
          const cookieOptions: any = {
            httpOnly: trimmedCookie.includes("HttpOnly"),
            secure: trimmedCookie.includes("Secure") || req.nextUrl.protocol === "https:",
            sameSite: trimmedCookie.includes("SameSite=Strict")
              ? "strict"
              : trimmedCookie.includes("SameSite=None")
              ? "none"
              : "lax",
            path: "/",
            maxAge: 60 * 60 * 24 * 365, // 1 year
          };

          // Extract maxAge or expires if present
          const maxAgeMatch = trimmedCookie.match(/Max-Age=(\d+)/);
          if (maxAgeMatch) {
            cookieOptions.maxAge = parseInt(maxAgeMatch[1]);
          }

          const expiresMatch = trimmedCookie.match(/Expires=([^;]+)/);
          if (expiresMatch) {
            cookieOptions.expires = new Date(expiresMatch[1]);
          }

          jar.set(name, value, cookieOptions);
        }
      }
    }
  } catch {
    // Ignore errors to avoid breaking the request pipeline
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/|static/|assets/|favicon.ico|robots.txt|sitemap.xml|manifest.json|site.webmanifest|apple-touch-icon.png|android-chrome-.*|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|avif|css|js|mjs|map|txt|woff2?|ttf|eot|pdf|mp4|webm)$).*)",
  ],
  runtime: "nodejs",
};

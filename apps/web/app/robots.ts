// app/robots.ts
import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const APP_ENV = process.env.NEXT_PUBLIC_APP_ENV ?? "prod";

export default function robots(): MetadataRoute.Robots {
  // Block everything on non-prod
  if (APP_ENV !== "prod") {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
      // No sitemap or host exposed on staging/dev
    };
  }

  // Prod only: allow site; (optionally) disallow internals
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin/", "/_next/", "/static/"],
      },
    ],
    sitemap: `https://getboost.tech/sitemap.xml`,
    host: "https://getboost.tech",
  };
}

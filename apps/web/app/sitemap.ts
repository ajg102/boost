// app/sitemap.ts
import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const APP_ENV = process.env.NEXT_PUBLIC_APP_ENV ?? "prod";

export default function sitemap(): MetadataRoute.Sitemap {
  // Return empty sitemap on staging/dev
  if (APP_ENV !== "prod") {
    return [];
  }

  const paths = ["/", "/tools/roi", "/features", "/blog", "/enterprise"] as const;
  const now = new Date();

  return paths.map((p) => ({
    url: `https://getboost.tech${p}`,
    lastModified: now,
    changeFrequency: p === "/" ? "weekly" : "monthly",
    priority: p === "/" ? 1 : 0.7,
  }));
}

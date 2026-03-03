import type { NextConfig } from "next";

const apex = process.env.NEXT_PUBLIC_APEX_DOMAIN ?? "example.com";
const appEnv = process.env.NEXT_PUBLIC_APP_ENV ?? "prod";
const escapedApex = apex.replace(/\./g, "\\."); // escape dots for regex

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "*.getboost.tech",
    "*.lvh.me",
    "*.staging.getboost.tech",
    "*.dev.getboost.tech",
    "lvh.me",
  ],
  experimental: {
    authInterrupts: true,
  },
  poweredByHeader: false,
  output: "standalone",
  serverExternalPackages: [
    "knex",
    "pg",
    "bcryptjs",
    "jsonwebtoken",
    "@aws-sdk/client-sqs",
    "fs",
    "pg-query-stream",
  ],
  transpilePackages: ["prettier"],
  async rewrites() {
    return [
      // ── Production: tenant subdomain → /t/:subdomain/:path*
      {
        // exclude Next internals and already-rewritten /t/* paths
        source: "/:path((?!_next/|api/|t/).*)",
        has: [
          // match host like acme.example.com (captures "acme")
          { type: "host", value: `^(?<subdomain>[^.]+)\\.${escapedApex}$` },
        ],
        missing: [
          { type: "host", value: `^${escapedApex}$` },
          { type: "host", value: `^www\\.${escapedApex}$` },
        ],
        destination: "/t/:subdomain/:path*",
      },

      {
        source: "/:path((?!_next/|api/|t/).*)",
        has: [{ type: "host", value: "^(?<subdomain>[^.]+)\\.lvh\\.me(?::\\d+)?$" }],
        destination: "/t/:subdomain/:path*",
      },
    ];
  },
  async headers() {
    if (appEnv === "prod") return [];
    return [
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noimageindex" }],
      },
    ];
  },
};

export default nextConfig;

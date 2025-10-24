import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  eslint: {
    ignoreDuringBuilds: false,
  },
  allowedDevOrigins: [
    "*.getboost.tech",
    "*.lvh.me",
    "*.staging.getboost.tech",
    "*.dev.getboost.tech",
    "lvh.me",
  ],
  poweredByHeader: false,
  output: "standalone",
  serverExternalPackages: ["knex", "pg", "bcryptjs", "jsonwebtoken", "@aws-sdk/client-sqs", "fs"],
};

export default nextConfig;

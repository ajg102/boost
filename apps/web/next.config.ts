import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // (FYI) `allowedDevOrigins` is a custom field—Next won't use it unless your code reads it.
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

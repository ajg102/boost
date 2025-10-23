import { appEnvSchema } from "@boost/config/web";

export function getBaseUrl(): string {
  return process.env.NODE_ENV === "development"
    ? "http://lvh.me:3000"
    : `https://${appEnvSchema.NEXT_PUBLIC_APEX_DOMAIN}`;
}

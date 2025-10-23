import { appEnvSchema } from "@boost/config/web";

/**
 * Return the application's base URL for the current environment.
 *
 * In development this is `http://lvh.me:3000`; otherwise it is `https://{NEXT_PUBLIC_APEX_DOMAIN}` taken from the runtime configuration.
 *
 * @returns The base URL string: `http://lvh.me:3000` when NODE_ENV is "development", `https://{NEXT_PUBLIC_APEX_DOMAIN}` otherwise.
 */
export function getBaseUrl(): string {
  return process.env.NODE_ENV === "development"
    ? "http://lvh.me:3000"
    : `https://${appEnvSchema.NEXT_PUBLIC_APEX_DOMAIN}`;
}
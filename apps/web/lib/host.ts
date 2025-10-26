import { appEnvSchema } from "@boost/config/web";
import { headers } from "next/headers";
import { NextRequest } from "next/server";

/**
 * Return the application's base URL for the current environment.
 *
 * In development this is `http://localhost:3000`; otherwise it is `https://{NEXT_PUBLIC_APEX_DOMAIN}` taken from the runtime configuration.
 *
 * @returns The base URL string: `http://localhost:3000` when NODE_ENV is "development", `https://{NEXT_PUBLIC_APEX_DOMAIN}` otherwise.
 */
export function getBaseUrl(): string {
  return process.env.NODE_ENV === "development"
    ? "http://localhost:3000"
    : `https://${appEnvSchema.NEXT_PUBLIC_APEX_DOMAIN}`;
}

export type Env = "production" | "staging" | "development" | "local" | "unknown";
export interface ResolvedHost {
  /** The normalized, lowercased viewer host (no trailing dot) */
  host: string;
  /** The matched apex (from APEX_HOSTS) */
  apex: Apex;
  /** Portion to the left of the apex, may be '' */
  subdomain: string;
  /** True if request is directly to the apex (no subdomain) */
  isApex: boolean;
  /** First label of subdomain as the tenant slug (null if none or 'www') */
  tenantSlug: string | null;
  /** Cookie Domain attribute to share across subdomains, or null (localhost) */
  cookieDomain: string | null;
  /** Derived environment from apex */
  env: Env;
  /** The full URL of the request */
  href: string;
  /** The origin of the request */
  origin: string;
  /** The pathname of the request */
  pathname: string;
  /** The search params of the request */
  searchParams: URLSearchParams;
}

export class UnknownHostError extends Error {
  constructor(public readonly host: string) {
    super(`Unknown host: ${host}`);
  }
}

export const APEX_HOSTS = [
  "getboost.tech",
  "staging.getboost.tech",
  "dev.getboost.tech",
  "localhost:3000",
  "lvh.me:3000",
] as const;
export type Apex = (typeof APEX_HOSTS)[number];

const APEX_SET = new Set<string>(APEX_HOSTS);

/**
 * Map an apex hostname to its deployment environment.
 *
 * @param apex - The apex hostname to map (one of the recognized apex values)
 * @returns The environment corresponding to `apex`: `prod` for getboost.tech, `staging` for staging.getboost.tech, `dev` for dev.getboost.tech, `local` for lvh.me or localhost, and `unknown` for any other value
 */
export function envForApex(apex: Apex): Env {
  switch (apex) {
    case "getboost.tech":
      return "production";
    case "staging.getboost.tech":
      return "staging";
    case "dev.getboost.tech":
      return "development";
    case "lvh.me:3000":
    case "localhost:3000":
      return "local";
    default:
      return "unknown";
  }
}

/**
 * Resolve and normalize a request host into its apex, subdomain, tenant, cookie domain, and environment.
 *
 * @param request - The NextApiRequest to resolve (may include port or trailing dot).
 * @returns A ResolvedHost describing the normalized `host`, the matched `apex`, the `subdomain` to the left of the apex (empty string for apex requests), `isApex`, `tenantSlug` (first subdomain label or `null` when absent or `"www"`), `cookieDomain` (`null` for `"localhost"`, otherwise `".{apex}"`), and the derived `env`.
 */
export async function resolveHost(request: NextRequest): Promise<ResolvedHost> {
  const headerStore = await headers();
  const inputHost =
    headerStore.get("x-viewer-host") ||
    headerStore.get("x-forwarded-host") ||
    headerStore.get("host") ||
    "";
  let host = inputHost.trim().toLowerCase();
  if (!host) throw new UnknownHostError(inputHost);
  if (host.endsWith(".")) host = host.slice(0, -1);

  // Find the longest apex that matches as a suffix (exact or ".apex")
  let matched: Apex | null = null;
  for (const candidate of APEX_HOSTS) {
    if (host === candidate || host.endsWith("." + candidate)) {
      if (!matched || candidate.length > matched.length) {
        matched = candidate as Apex;
      }
    }
  }
  if (!matched || !APEX_SET.has(matched)) {
    throw new UnknownHostError(host);
  }

  const apex = matched;
  const isApex = host === apex;
  const subdomain = isApex ? "" : host.slice(0, host.length - apex.length - 1); // drop "."
  const firstLabel = subdomain.split(".")[0] || "";

  // "www" always canonicalizes to apex (middleware issues redirect)
  const tenantSlug = !subdomain || firstLabel === "www" ? null : firstLabel;

  const cookieDomain = `.${apex}`; // domain cookie to share across subdomains

  return {
    host,
    apex,
    subdomain,
    isApex,
    tenantSlug,
    cookieDomain,
    env: envForApex(apex),
    href: `${request.nextUrl.protocol}//${host}${request.nextUrl.pathname}${request.nextUrl.search}`,
    origin: `${request.nextUrl.protocol}//${host}`,
    pathname: request.nextUrl.pathname,
    searchParams: request.nextUrl.searchParams,
  };
}

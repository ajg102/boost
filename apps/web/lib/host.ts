import { appEnvSchema } from "@boost/config/web";
import { NextRequest } from "next/server";

/**
 * Determine the application's base URL for the current environment.
 *
 * @returns `http://localhost:3000` when NODE_ENV is "development", otherwise `https://{NEXT_PUBLIC_APEX_DOMAIN}` where `{NEXT_PUBLIC_APEX_DOMAIN}` is taken from the runtime configuration.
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
 * Determine the deployment environment for a given apex hostname.
 *
 * @param apex - The apex hostname to map (one of the values from APEX_HOSTS)
 * @returns `production` for `getboost.tech`, `staging` for `staging.getboost.tech`, `development` for `dev.getboost.tech`, `local` for `lvh.me:3000` or `localhost:3000`, and `unknown` for any other value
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

function getApexForStage(stage: string): Apex {
  if (process.env.NODE_ENV === "development") {
    return "lvh.me:3000";
  }
  switch (stage) {
    case "prod":
      return "getboost.tech";
    case "dev":
      return "dev.getboost.tech";
    case "staging":
      return "staging.getboost.tech";
    default:
      return "getboost.tech";
  }
}

/**
 * Resolve and normalize a request host into its apex, subdomain, tenant, cookie domain, and environment.
 *
 * @param request - The NextRequest to resolve (may include port or trailing dot).
 * @returns A ResolvedHost describing the normalized `host`, the matched `apex`, the `subdomain` to the left of the apex (empty string for apex requests), `isApex`, `tenantSlug` (first subdomain label or `null` when absent or `"www"`), `cookieDomain` (`null` for `"localhost"`, otherwise `".{apex}"`), and the derived `env`.
 */
export function resolveHost(request: NextRequest): ResolvedHost {
  const inputHost =
    request.headers.get("x-viewer-host") ||
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "";
  console.log(`Input host: ${inputHost}`);
  console.log(`Request protocol: ${request.nextUrl.protocol}`);
  console.log(`X-Forwarded-Proto: ${request.headers.get("x-forwarded-proto")}`);
  console.log(`CloudFront-Viewer-Protocol: ${request.headers.get("cloudfront-viewer-protocol")}`);
  let host = inputHost.trim().toLowerCase();
  if (!host) throw new UnknownHostError(inputHost);
  if (host.endsWith(".")) host = host.slice(0, -1);

  // Handle internal ALB hostnames - preserve original subdomain from CloudFront headers
  console.log(`Checking if host is internal ALB: ${host}`);
  if (host.includes(".elb.amazonaws.com") || host.includes(".internal")) {
    console.log(`Host is internal ALB, processing...`);
    // For internal ALB requests, check if we have the original host from CloudFront
    const originalHost =
      request.headers.get("x-viewer-host") || request.headers.get("x-forwarded-host");

    if (originalHost) {
      // Use the original host from CloudFront, which preserves subdomains
      console.log(`Internal ALB request with original host: ${host} -> ${originalHost}`);

      // Process the original host instead of the ELB hostname
      let originalHostLower = originalHost.trim().toLowerCase();
      if (originalHostLower.endsWith(".")) originalHostLower = originalHostLower.slice(0, -1);

      // Find the longest apex that matches as a suffix (exact or ".apex")
      let matched: Apex | null = null;
      for (const candidate of APEX_HOSTS) {
        if (originalHostLower === candidate || originalHostLower.endsWith("." + candidate)) {
          if (!matched || candidate.length > matched.length) {
            matched = candidate as Apex;
          }
        }
      }

      if (matched && APEX_SET.has(matched)) {
        // We found a valid apex, process normally
        const apex = matched;
        const isApex = originalHostLower === apex;
        const subdomain = isApex
          ? ""
          : originalHostLower.slice(0, originalHostLower.length - apex.length - 1);
        const firstLabel = subdomain.split(".")[0] || "";
        const tenantSlug = !subdomain || firstLabel === "www" ? null : firstLabel;
        const cookieDomain = `.${apex}`;

        // Determine correct protocol for external URLs
        const getExternalProtocol = () => {
          const forwardedProto = request.headers.get("x-forwarded-proto");
          if (forwardedProto) {
            return forwardedProto.split(",")[0].trim() + ":";
          }
          const viewerProto = request.headers.get("cloudfront-viewer-protocol");
          if (viewerProto) {
            return viewerProto + ":";
          }
          if (apex.includes("getboost.tech")) {
            return "https:";
          }
          return request.nextUrl.protocol;
        };

        const externalProtocol = getExternalProtocol();

        return {
          host: originalHostLower,
          apex,
          subdomain,
          isApex,
          tenantSlug,
          cookieDomain,
          env: envForApex(apex),
          href: `${externalProtocol}//${originalHostLower}${request.nextUrl.pathname}${request.nextUrl.search}`,
          origin: `${externalProtocol}//${originalHostLower}`,
          pathname: request.nextUrl.pathname,
          searchParams: request.nextUrl.searchParams,
        };
      }
    }

    // Fallback: if no original host or invalid host, treat as apex request
    const stage = process.env.STAGE || "dev";
    const defaultApex = getApexForStage(stage);

    console.log(
      `Internal ALB request without valid original host: ${host} -> ${defaultApex} (stage: ${stage})`
    );

    // Use https for production domains, http for localhost development
    const protocol =
      defaultApex.includes("localhost") || defaultApex.includes("lvh.me") ? "http" : "https";

    return {
      host: defaultApex,
      apex: defaultApex as Apex,
      subdomain: "",
      isApex: true,
      tenantSlug: null,
      cookieDomain: `.${defaultApex}`,
      env: envForApex(defaultApex),
      href: `${protocol}://${defaultApex}${request.nextUrl.pathname}${request.nextUrl.search}`,
      origin: `${protocol}://${defaultApex}`,
      pathname: request.nextUrl.pathname,
      searchParams: request.nextUrl.searchParams,
    };
  }

  console.log(`Host is NOT internal ALB, proceeding with normal processing`);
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

  // Determine the correct protocol for external URLs
  // In Fargate behind ALB, requests come in as http internally but should be https externally
  const getExternalProtocol = () => {
    // Check for forwarded protocol headers (ALB/CloudFront)
    const forwardedProto = request.headers.get("x-forwarded-proto");
    console.log(`getExternalProtocol - forwardedProto: ${forwardedProto}`);
    if (forwardedProto) {
      const protocol = forwardedProto.split(",")[0].trim() + ":";
      console.log(`getExternalProtocol - using forwardedProto: ${protocol}`);
      return protocol;
    }

    // Check for CloudFront viewer protocol
    const viewerProto = request.headers.get("cloudfront-viewer-protocol");
    console.log(`getExternalProtocol - viewerProto: ${viewerProto}`);
    if (viewerProto) {
      const protocol = viewerProto + ":";
      console.log(`getExternalProtocol - using viewerProto: ${protocol}`);
      return protocol;
    }

    // For production domains, always use https
    console.log(
      `getExternalProtocol - checking apex: ${apex}, includes getboost.tech: ${apex.includes(
        "getboost.tech"
      )}`
    );
    if (apex.includes("getboost.tech")) {
      console.log(`getExternalProtocol - using https for production domain`);
      return "https:";
    }

    // Fall back to request protocol for localhost
    console.log(
      `getExternalProtocol - falling back to request protocol: ${request.nextUrl.protocol}`
    );
    return request.nextUrl.protocol;
  };

  const externalProtocol = getExternalProtocol();
  console.log(`Final external protocol: ${externalProtocol}`);

  return {
    host,
    apex,
    subdomain,
    isApex,
    tenantSlug,
    cookieDomain,
    env: envForApex(apex),
    href: `${externalProtocol}//${host}${request.nextUrl.pathname}${request.nextUrl.search}`,
    origin: `${externalProtocol}//${host}`,
    pathname: request.nextUrl.pathname,
    searchParams: request.nextUrl.searchParams,
  };
}

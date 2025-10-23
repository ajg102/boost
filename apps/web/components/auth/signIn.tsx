"use client";

import { signIn as clientSignIn, useSession } from "next-auth/react";
import { useEffect, useRef } from "react";
import { v4 as uuidv4 } from "uuid";

const ANON_COOKIE = "boost_anonymous_id";
const ONCE_KEY = "__anon_bootstrapped";
const INFLIGHT_KEY = "__anon_bootstrap_inflight";

/**
 * Detects whether a NextAuth authentication session cookie is present in document.cookie.
 *
 * @returns `true` if a NextAuth session token cookie (`authjs.session-token` or `__Secure-authjs.session-token`) exists, `false` otherwise.
 */
function hasAuthCookie() {
  const c = document.cookie;
  return c.includes("authjs.session-token=") || c.includes("__Secure-authjs.session-token=");
}

/**
 * Retrieves the anonymous identifier from cookies or creates and persists a new one.
 *
 * If an anonymous ID cookie does not exist, a new UUID is generated and written to a non-HttpOnly cookie named by `ANON_COOKIE` with `Path=/`, `SameSite=Lax`, and a max age of one year.
 *
 * @returns The anonymous identifier string from the existing cookie or the newly created value.
 */
function getOrCreateAnonId() {
  const fromCookie = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${ANON_COOKIE}=`))
    ?.split("=")[1];
  if (fromCookie) return fromCookie;
  const id = uuidv4();
  // (client-set cookie can't be httpOnly; fine for anon id)
  document.cookie = `${ANON_COOKIE}=${id}; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 365}`;
  return id;
}

/**
 * Boots an anonymous client-side session when no authenticated session is detected.
 *
 * Runs once per mount in the browser when the NextAuth session is unauthenticated, no auth session cookie exists, and no error query parameter is present; it initiates an anonymous sign-in flow (with a fallback request if needed) and uses sessionStorage/localStorage flags to prevent concurrent or repeated bootstrap attempts.
 */
export default function AnonBootstrap() {
  const { status } = useSession(); // "loading" | "authenticated" | "unauthenticated"
  const started = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (started.current) return; // prevent re-run in same mount
    if (status === "loading") return; // wait for real status
    if (status !== "unauthenticated") return; // only when no session
    if (hasAuthCookie()) return; // cookie already present, nothing to do
    if (new URLSearchParams(window.location.search).has("error")) return; // don't loop on error
    if (sessionStorage.getItem(INFLIGHT_KEY)) return; // prevent parallel runs (Strict Mode / HMR)

    started.current = true;
    sessionStorage.setItem(INFLIGHT_KEY, "1");

    (async () => {
      try {
        const anonId = getOrCreateAnonId();

        // Trigger credentials sign-in (browser POST to /api/auth/callback/anonymous)
        await clientSignIn("anonymous", { anonId }, { redirect: false });

        // Fallback only if cookie still missing (v5 quirk with credentials+DB)
        if (!hasAuthCookie()) {
          await fetch("/api/session", {
            method: "POST",
            credentials: "include",
            cache: "no-store",
          });
        }
      } finally {
        sessionStorage.removeItem(INFLIGHT_KEY);
        // mark that we attempted once this mount; prevents accidental loops on re-renders
        localStorage.setItem(ONCE_KEY, "1");
      }
    })();
  }, [status]);

  return null;
}

/**
 * Renders a full-screen loading splash with a logo, three animated dots, and "Loading..." text.
 *
 * Decorative UI shown while authentication or app initialization is in progress.
 *
 * @returns The loading splash element to display during loading.
 */
function LoadingSplash() {
  return (
    <div className="fixed inset-0 bg-background flex items-center justify-center z-50">
      <div className="flex flex-col items-center space-y-6">
        {/* Boost Logo */}
        <div className="w-16 h-16 animate-pulse">
          <img src="/favicon.svg" alt="Boost" className="w-full h-full" />
        </div>

        {/* Loading dots */}
        <div className="flex space-x-2">
          <div
            className="w-2 h-2 bg-primary rounded-full animate-bounce"
            style={{ animationDelay: "0s" }}
          ></div>
          <div
            className="w-2 h-2 bg-primary rounded-full animate-bounce"
            style={{ animationDelay: "0.1s" }}
          ></div>
          <div
            className="w-2 h-2 bg-primary rounded-full animate-bounce"
            style={{ animationDelay: "0.2s" }}
          ></div>
        </div>

        {/* Loading text */}
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    </div>
  );
}

/**
 * Renders children only when the user session is authenticated; otherwise shows a full-screen loading splash.
 *
 * @param children - Content to render when authentication is confirmed
 * @returns The authenticated content when session status is "authenticated", or a loading splash element while authentication is pending
 */
export function Gate({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  if (status !== "authenticated") return <LoadingSplash />;
  return <>{children}</>;
}
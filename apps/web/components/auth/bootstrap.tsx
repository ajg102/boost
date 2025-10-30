"use client";

import { ANON_COOKIE_MAX_AGE_SECONDS, ANONYMOUS_COOKIE_NAME } from "lib/auth/session";
import { signIn, useSession } from "next-auth/react";
import { redirect, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { v4 as uuidv4 } from "uuid";

/**
 * Retrieve the anonymous identifier from the ANONYMOUS_COOKIE_NAME cookie, or create and persist a new one.
 *
 * If no cookie exists, a UUID is generated, stored in a cookie named `ANONYMOUS_COOKIE_NAME` with `Path=/`, `SameSite=Lax`, and `Max-Age` set to `ANON_COOKIE_MAX_AGE_SECONDS`, and then returned.
 *
 * @returns The anonymous ID string read from the cookie or the newly generated ID.
 */
function getOrCreateAnonId() {
  const found = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${ANONYMOUS_COOKIE_NAME}=`))
    ?.split("=")[1];
  if (found) return found;
  const id = uuidv4();
  // (client cookies can't be httpOnly—fine for anon id)
  document.cookie = `${ANONYMOUS_COOKIE_NAME}=${id}; Path=/; SameSite=Lax; Max-Age=${ANON_COOKIE_MAX_AGE_SECONDS};`;
  return id;
}

/**
 * Normalize a URL or path to an absolute URL on the current origin.
 *
 * @param urlOrPath - An absolute URL, an origin-relative or path-relative string, or `null`/`undefined`. If falsy, the origin root (`"/"`) is used.
 * @returns An absolute URL string based on the current page origin; returns the origin root (`"/"`) as an absolute URL when the input is invalid or missing.
 */
function toAbsoluteOnThisOrigin(urlOrPath: string | null | undefined) {
  const fallback = "/";
  try {
    const base = window.location.origin;
    console.log("toAbsoluteOnThisOrigin", urlOrPath, base);
    // Handles absolute, relative, and empty
    return new URL(urlOrPath || fallback, base).toString();
  } catch {
    return new URL(fallback, window.location.origin).toString();
  }
}

/**
 * Bootstraps client-side authentication and redirects the user based on session state and an optional `redirectTo` query parameter.
 *
 * On first mount only, the component:
 * - Resolves `redirectTo` to an absolute URL on the current origin.
 * - If a session exists, navigates immediately to that URL.
 * - If no session exists, ensures an anonymous ID cookie and initiates an anonymous sign-in that will redirect to that URL.
 *
 * @returns `null` — this component renders nothing.
 */
export default function BootstrapAuth() {
  const { data: session } = useSession();
  const sp = useSearchParams();
  const once = useRef(false);

  useEffect(() => {
    if (once.current) return;
    once.current = true;

    const redirectTo = toAbsoluteOnThisOrigin(sp.get("redirectTo"));
    console.log("redirectTo", redirectTo);
    if (session) {
      return redirect(redirectTo);
    }
    const anonId = getOrCreateAnonId();

    (async () => {
      await signIn("anonymous", { anonId, redirectTo });
    })();
    // No further code runs after navigation begins
  }, [sp, session]);

  return null;
}

"use client";

import { ANON_COOKIE_MAX_AGE_SECONDS, ANONYMOUS_COOKIE_NAME } from "lib/auth/session";
import { signIn, useSession } from "next-auth/react";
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

const EnsureAuth = ({ children }: { children: React.ReactNode }) => {
  const { data: session } = useSession();
  const once = useRef(false);
  useEffect(() => {
    // Bail early if already processed
    if (once.current) {
      return;
    }

    // If session exists, mark as processed and return early
    if (session) {
      once.current = true;
      return;
    }

    const anonId = getOrCreateAnonId();

    (async () => {
      try {
        await signIn("anonymous", { anonId, redirect: false });
        once.current = true;
      } catch (error) {
        console.error("Failed to sign in anonymously:", error);
        once.current = false;
      }
    })();
  }, [session]);

  if (!session) {
    return null;
  }

  return children;
};

export default EnsureAuth;

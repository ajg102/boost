"use client";

import { ANON_COOKIE_MAX_AGE_SECONDS, ANONYMOUS_COOKIE_NAME } from "lib/auth/session";
import { signIn, useSession } from "next-auth/react";
import { redirect, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { v4 as uuidv4 } from "uuid";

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

function toAbsoluteOnThisOrigin(urlOrPath: string | null | undefined) {
  const fallback = "/";
  try {
    const base = window.location.origin;
    // Handles absolute, relative, and empty
    return new URL(urlOrPath || fallback, base).toString();
  } catch {
    return new URL(fallback, window.location.origin).toString();
  }
}

export default function BootstrapAuth() {
  const { data: session } = useSession();
  const sp = useSearchParams();
  const once = useRef(false);

  useEffect(() => {
    if (once.current) return;
    once.current = true;

    const redirectTo = toAbsoluteOnThisOrigin(sp.get("redirectTo"));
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

"use client";

import { signIn, useSession } from "next-auth/react";
import { redirect, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { v4 as uuidv4 } from "uuid";

const ANON_COOKIE = "boost_anonymous_id";

function getOrCreateAnonId() {
  const found = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${ANON_COOKIE}=`))
    ?.split("=")[1];
  if (found) return found;
  const id = uuidv4();
  // (client cookies can't be httpOnly—fine for anon id)
  document.cookie = `${ANON_COOKIE}=${id}; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 365}`;
  return id;
}

export default function BootstrapAuth() {
  const { data: session } = useSession();
  const sp = useSearchParams();
  const once = useRef(false);

  useEffect(() => {
    if (once.current) return;
    once.current = true;

    const redirectTo = sp.get("redirectTo") || "/";
    if (session) {
      return redirect(redirectTo);
    }
    const anonId = getOrCreateAnonId();

    (async () => {
      await signIn("anonymous", { anonId, redirectTo });
    })();
    // No further code runs after navigation begins
  }, [sp]);

  // Optional minimal UI while redirecting
  return null;
}

"use client";

import { Button } from "components/ui/button";
import { ANON_COOKIE_MAX_AGE_SECONDS, ANONYMOUS_COOKIE_NAME } from "lib/auth/session";
import { Loader2 } from "lucide-react";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { v4 as uuidv4 } from "uuid";

/**
 * Return the existing anonymous identifier from the ANONYMOUS_COOKIE_NAME cookie or create and persist a new one.
 *
 * If no cookie is present, a new UUID is generated, written to a cookie named `ANONYMOUS_COOKIE_NAME` with `Path=/`, `SameSite=Lax`, and `Max-Age` set to `ANON_COOKIE_MAX_AGE_SECONDS`, and then returned.
 *
 * @returns The anonymous ID string read from the cookie or the newly generated ID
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

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

const EnsureAuth = ({ children }: { children: React.ReactNode }) => {
  const { data: session } = useSession();
  const [retryCount, setRetryCount] = useState(0);
  const [hasFailed, setHasFailed] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // If session exists, reset retry state and return early
    if (session) {
      setRetryCount(0);
      setHasFailed(false);
      return;
    }

    if (retryCount >= MAX_RETRIES) {
      setHasFailed(true);
      return;
    }

    const anonId = getOrCreateAnonId();
    let timeoutId: NodeJS.Timeout | null = null;

    (async () => {
      try {
        await signIn("anonymous", { anonId, redirect: false });
        // Success - reset retry count
        setRetryCount(0);
        setHasFailed(false);
      } catch (error) {
        console.error(
          `Failed to sign in anonymously (attempt ${retryCount + 1}/${MAX_RETRIES}):`,
          error
        );
        // Schedule a retry with exponential backoff
        const delay = RETRY_DELAY_MS * Math.pow(2, retryCount);
        timeoutId = setTimeout(() => {
          setRetryCount((prev) => prev + 1);
        }, delay);
      }
    })();

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [session, retryCount]);

  if (session) {
    return children;
  }

  // Show fallback UI after max retries
  if (hasFailed) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-bold">Unable to connect</h1>
          <p className="text-muted-foreground">
            We couldn't establish a connection. Please refresh the page to try again.
          </p>
          <Button onClick={() => router.refresh()} variant="default" size="lg">
            Refresh Page
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="text-center space-y-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
        <p className="text-muted-foreground">Loading...</p>
      </div>
    </div>
  );
};

export default EnsureAuth;

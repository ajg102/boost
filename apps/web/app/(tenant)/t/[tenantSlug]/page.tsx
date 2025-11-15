"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Redirects the user to the `/intake` route and renders nothing.
 *
 * This component performs a client-side navigation to `/intake` when mounted.
 *
 * @returns `null` — the component does not produce any UI
 */
function TenantPage() {
  const router = useRouter();
  useEffect(() => {
    void router.push("/intake");
  }, [router]);
  return null;
}

export default TenantPage;
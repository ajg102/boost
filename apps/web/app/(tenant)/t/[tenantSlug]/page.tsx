"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Redirects the current request to the `/intake` route.
 *
 */
function TenantPage() {
  const router = useRouter();
  useEffect(() => {
    void router.push("/intake");
  }, [router]);
  return null;
}

export default TenantPage;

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
    router.push("/intake");
  }, []);
  return null;
}

export default TenantPage;

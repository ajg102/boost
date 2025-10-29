"use client";
import { redirect } from "next/navigation";
import { useEffect } from "react";

/**
 * Redirects the current request to the `/intake` route.
 *
 */
function TenantPage() {
  useEffect(() => {
    console.log("TENANT PAGE > REDIRECTING");
    redirect("/intake");
  }, []);

  return null;
}

export default TenantPage;

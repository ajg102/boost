import { redirect } from "next/navigation";

/**
 * Redirects the current request to the `/intake` route.
 *
 * This page component performs an unconditional navigation to `/intake`.
 */
function TenantPage() {
  console.log("TENANT PAGE > REDIRECTING");
  redirect("/intake");
}

export default TenantPage;

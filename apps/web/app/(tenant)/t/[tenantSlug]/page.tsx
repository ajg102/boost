"use client";

import Link from "next/link";

/**
 * Redirects the current request to the `/intake` route.
 *
 */
function TenantPage() {
  return (
    <div>
      Tenant Page <Link href="/intake">Intake</Link>
    </div>
  );
}

export default TenantPage;

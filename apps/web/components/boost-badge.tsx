"use client";

import { TrendingUp } from "lucide-react";
import Link from "next/link";

/**
 * Render a fixed bottom-right pill labeled "Powered by Boost" that links to Boost's website.
 *
 * The link opens in a new browser tab and includes an accessible `aria-label` indicating it will open in a new tab.
 *
 * @returns A JSX element containing the floating badge
 */
export function BoostBadge() {
  return (
    <div className="fixed bottom-4 right-4 z-50">
      <Link
        href={`https://${process.env.NEXT_PUBLIC_APEX_DOMAIN}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Powered by Boost (opens in a new tab)"
        className="relative inline-flex items-center gap-2 rounded-full  shadow-md px-4 py-2 text-sm font-semibold hover:shadow-lg transition-shadow overflow-hidden boost-shimmer-border text-white bg-gray-900"
      >
        <TrendingUp className="h-4 w-4" />
        <span className="relative z-10">Powered by Boost</span>
      </Link>
    </div>
  );
}

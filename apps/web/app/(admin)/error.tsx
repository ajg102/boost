"use client";

import { useEffect } from "react";

interface AdminErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Render an admin-focused error UI that displays a friendly message, retry and navigation actions, and optional development-only error details.
 *
 * @param error - The error to display; may include an optional `digest` used as an error identifier in development details
 * @param reset - Callback to reset the error state and attempt recovery
 * @returns The React element for the admin error page
 */
export default function AdminErrorPage({ error, reset }: AdminErrorPageProps) {
  useEffect(() => {
    // Log the error to the console for debugging
    console.error("Admin error:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center max-w-lg mx-auto p-8">
        <div className="mb-8">
          <div className="text-6xl mb-4">🔧</div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Error</h1>
          <p className="text-gray-600 mb-6">
            Something went wrong in the admin panel. Please try again or contact support if the
            problem persists.
          </p>
        </div>

        <div className="space-y-4">
          <button
            onClick={reset}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-md transition-colors"
          >
            Try Again
          </button>

          <button
            onClick={() => (window.location.href = "/admin")}
            className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-3 px-6 rounded-md transition-colors"
          >
            Back to Admin Dashboard
          </button>

          <button
            onClick={() => (window.location.href = "/")}
            className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2 px-4 rounded-md transition-colors"
          >
            Go to Home
          </button>
        </div>

        {process.env.NODE_ENV === "development" && (
          <details className="mt-8 text-left">
            <summary className="cursor-pointer text-sm text-gray-500 hover:text-gray-700">
              Error Details (Development)
            </summary>
            <div className="mt-2 p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-800 font-mono break-words">{error.message}</p>
              {error.digest && (
                <p className="text-xs text-red-600 mt-2">Error ID: {error.digest}</p>
              )}
              <p className="text-xs text-red-600 mt-2">
                Stack: {error.stack?.split("\n").slice(0, 5).join("\n")}
              </p>
            </div>
          </details>
        )}
      </div>
    </div>
  );
}
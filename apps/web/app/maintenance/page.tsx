import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Maintenance - Boost",
  description: "Boost is currently under maintenance. We'll be back soon!",
  robots: "noindex, nofollow",
};

/**
 * Render the maintenance page shown when the application is in maintenance mode.
 *
 * Displays a centered static UI informing users the site is undergoing maintenance,
 * shows a progress/status indicator, contact email, and a footer notice.
 *
 * @returns A JSX element containing the maintenance UI.
 */
export default function MaintenancePage() {
  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
        {/* Maintenance Icon */}
        <div className="mb-6">
          <div className="mx-auto w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center">
            <svg
              className="w-8 h-8 text-orange-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </div>
        </div>

        {/* Title */}
        <h1 className="text-2xl font-bold text-gray-900 mb-4">We&apos;re Under Maintenance</h1>

        {/* Description */}
        <p className="text-gray-600 mb-6 leading-relaxed">
          We&apos;re currently performing scheduled maintenance to improve your experience.
          We&apos;ll be back online shortly.
        </p>

        {/* Status */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-center space-x-2">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
            <span className="text-sm text-blue-700 font-medium">Maintenance in progress</span>
          </div>
        </div>

        {/* Contact Info */}
        <div className="text-sm text-gray-500">
          <p>Need immediate assistance?</p>
          <p className="mt-1">
            Contact us at{" "}
            <a
              href="mailto:blake@getboost.tech"
              className="text-blue-600 hover:text-blue-700 font-medium"
              aria-label="Email Boost at blake@getboost.tech"
            >
              blake@getboost.tech
            </a>
          </p>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <p className="text-xs text-gray-400">© 2025 Boost. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "404 - Page Not Found",
  description: "The page you are looking for does not exist.",
};

/**
 * Renders a full-screen 404 "Not Found" page with a heading, message, and a link back to the home page.
 *
 * The component returns centered content containing a large "404" heading, an "Oops! Page not found" message,
 * and a client-side Link to "/" styled as an underlined blue link.
 *
 * @returns The JSX for the NotFound page.
 */
export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">404</h1>
        <p className="text-xl text-gray-600 mb-4">Oops! Page not found</p>
        <Link href="/" className="text-blue-500 hover:text-blue-700 underline">
          Return to Home
        </Link>
      </div>
    </div>
  );
}

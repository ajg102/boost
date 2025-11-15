import { BackButton } from "components/ui/back-button";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "404 - Page Not Found",
  description: "The page you are looking for does not exist.",
  robots: process.env.NEXT_PUBLIC_APP_ENV === "prod" ? "index, follow" : "noindex, nofollow",
};

/**
 * Renders a full-screen 404 "Not Found" page with a heading, message, and navigation actions.
 *
 * The component displays a centered card containing an icon, a "404" heading, a "Page not found" message,
 * and action buttons to return home or go back.
 *
 * @returns The JSX for the NotFound page.
 */
export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-8">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/30">
            <svg
              className="h-6 w-6 text-blue-600 dark:text-blue-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <CardTitle className="text-2xl font-bold text-blue-600 dark:text-blue-500">404</CardTitle>
          <CardDescription className="text-lg font-semibold text-foreground">
            Page Not Found
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-sm text-muted-foreground">
            The page you are looking for doesn&apos;t exist or has been moved. Please check the URL
            or return to the home page.
          </p>
          <div className="flex flex-col gap-2">
            <Button asChild className="w-full">
              <Link href="/">Return to Home</Link>
            </Button>
            <BackButton />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

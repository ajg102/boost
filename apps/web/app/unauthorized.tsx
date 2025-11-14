import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "401 - Unauthorized",
  description: "You don't have permission to access this resource.",
  robots: process.env.NEXT_PUBLIC_APP_ENV === "prod" ? "index, follow" : "noindex, nofollow",
};

/**
 * Renders a full-screen 401 "Unauthorized" page with a heading, message, and navigation actions.
 *
 * The component displays a centered card containing an icon, a "401" heading, an unauthorized access message,
 * and action buttons to return home or sign in.
 *
 * @returns The JSX for the Unauthorized page.
 */
export default function Unauthorized() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-8">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
            <svg
              className="h-6 w-6 text-amber-600 dark:text-amber-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <CardTitle className="text-2xl font-bold text-amber-600 dark:text-amber-500">
            401
          </CardTitle>
          <CardDescription className="text-lg font-semibold text-foreground">
            Unauthorized Access
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-sm text-muted-foreground">
            You don&apos;t have permission to access this resource. Please contact your
            administrator if you believe this is an error.
          </p>
          <div className="flex flex-col gap-2">
            <Button asChild className="w-full">
              <Link href="/">Return to Home</Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href="/auth/sign-in">Sign In</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

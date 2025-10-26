import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import Link from "next/link";

interface AuthErrorPageProps {
  searchParams: Promise<{
    message?: string;
  }>;
}

/**
 * Renders the sign-in error page displayed when authentication fails.
 *
 * Shows a title, an error message (from `searchParams.message` or a default),
 * guidance text, and actions to retry sign-in or return to the home page.
 *
 * @param searchParams - Object containing optional query parameters; `message` is an optional error string to display to the user
 * @returns The page's React element that presents the sign-in error UI
 */
export default async function AuthErrorPage({ searchParams }: AuthErrorPageProps) {
  const sp = await searchParams;
  const message = sp.message || "An error occurred during sign-in";

  // Default error message if none provided

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-8">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
            <svg
              className="h-6 w-6 text-red-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </div>
          <CardTitle className="text-2xl font-bold text-red-600">Sign-In Failed</CardTitle>
          <CardDescription>{message}</CardDescription>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-sm text-muted-foreground">
            Please try signing in again or contact support if the problem persists.
          </p>
          <div className="flex flex-col gap-2">
            <Button asChild className="w-full">
              <Link href="/auth/sign-in">Try Signing In Again</Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href="/">Go to Home</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

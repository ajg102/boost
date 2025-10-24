"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { Input } from "components/ui/input";
// import { isErr } from "@/models/error/utils";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

// Form validation schema
const signInSchema = z.object({
  email: z.email("Please enter a valid email address"),
});

type SignInFormData = z.infer<typeof signInSchema>;

/**
 * Render a validated, email-only sign-in form that sends a sign-in link and shows a post-submission confirmation.
 *
 * Reads `sId`, `returnUrl`, and `kickoff` from the URL search params (defaults `returnUrl` to `/results/${sId}/engagement` when `sId` is present), submits the email along with `sessionId`, `returnUrl`, and a boolean `kickoff` flag, and displays a consistent success message regardless of whether the email exists to prevent enumeration.
 *
 * @returns A JSX element containing the sign-in form UI or the post-submission confirmation view.
 */
export function SignInForm() {
  const searchParams = useSearchParams();
  const [isEmailSent, setIsEmailSent] = useState(false);

  const form = useForm<SignInFormData>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
    },
  });

  const journeyId = searchParams.get("journeyId") ?? undefined;
  const returnUrl =
    searchParams.get("returnUrl") ?? (journeyId ? `/results/${journeyId}/engagement` : "/account");
  const kickoff = searchParams.get("kickoff") ?? "";

  const onSubmit = async (data: SignInFormData) => {
    // const res = await signIn({
    //   ...data,
    //   journeyId,
    //   returnUrl,
    //   kickoff: kickoff === "yes",
    // });

    // if (isErr(res)) {
    //   toast.error(res.error.message);
    //   return;
    // }

    setIsEmailSent(true);
    toast.success("Sign-in link sent to your email!");
  };

  if (isEmailSent) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-8">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
              <svg
                className="h-6 w-6 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <CardTitle className="text-2xl font-bold">Check Your Email</CardTitle>
            <CardDescription>
              We've sent a sign-in link to your email address. Click the link to sign in to your
              account.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-sm text-muted-foreground mb-4">
              Didn't receive the email? Check your spam folder or try again.
            </p>
            <Button variant="outline" onClick={() => setIsEmailSent(false)} className="w-full">
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-8">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Sign In to Your Account</CardTitle>
          <CardDescription>
            Enter your email address and we'll send you a secure sign-in link
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Email Field */}
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="you@company.com"
                        {...field}
                        className="w-full"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Submit Button */}
              <Button
                type="submit"
                className="w-full"
                disabled={form.formState.isSubmitting}
                size="lg"
              >
                {form.formState.isSubmitting ? "Sending Sign-In Link..." : "Send Sign-In Link"}
              </Button>

              {/* Create Account Link */}
              <div className="text-center">
                <p className="text-sm text-muted-foreground">
                  Don't have an account?{" "}
                  <Link
                    href={`/auth/create-account?${searchParams.toString()}`}
                    className="text-primary underline hover:no-underline"
                  >
                    Create one
                  </Link>
                </p>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
      <div className="w-full max-w-md mt-4">
        <div className="bg-muted/50 rounded-lg p-4 space-y-2">
          <h4 className="font-medium text-sm">Secure Sign-In</h4>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>• No passwords required - we'll email you a secure link</li>
            <li>• Links expire after 15 minutes for security</li>
            <li>• Access your saved journey results and progress</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

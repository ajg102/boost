"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { Input } from "components/ui/input";
// import { isErr } from "models/error/utils";
import { signUp } from "app/actions/auth/signUp";
import SampleResult from "components/marketing/SampleResult";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "components/ui/dialog";
import { Eye } from "lucide-react";
import { isErr } from "models/error/utils";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { toast } from "sonner";

// Form validation schema
const createAccountSchema = z.object({
  email: z.email("Please enter a valid email address"),
  firstName: z
    .string()
    .min(1, "First name is required")
    .min(2, "First name must be at least 2 characters")
    .max(50, "First name must be fewer than 50 characters"),
  lastName: z
    .string()
    .min(1, "Last name is required")
    .min(2, "Last name must be at least 2 characters")
    .max(50, "Last name must be fewer than 50 characters"),
});

type CreateAccountFormData = z.infer<typeof createAccountSchema>;

/**
 * Render the account creation form and handle sign-up submission.
 *
 * Validates user input, calls `signUp` with the form data, displays a toast with the error message if sign-up fails, and on success navigates to the raw `returnUrl` query parameter when present or to `/`.
 *
 * @returns The account creation UI as a JSX element.
 */
export function CreateAccountForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { update, data: session } = useSession();

  const form = useForm<CreateAccountFormData>({
    resolver: zodResolver(createAccountSchema),
    defaultValues: {
      email: "",
      firstName: "",
      lastName: "",
    },
  });

  const rawReturnUrl = searchParams.get("returnUrl");

  const onSubmit = async (data: CreateAccountFormData) => {
    const res = await signUp(data);

    if (isErr(res)) {
      toast.error(res.error.message);
      return;
    }

    // Transform snake_case DB fields to camelCase Session shape
    const userData = {
      id: res.data.user.id,
      email: res.data.user.email,
      name: res.data.user.name,
      image: res.data.user.image,
      firstName: res.data.user.first_name,
      lastName: res.data.user.last_name,
      isAnonymous: false,
    };

    try {
      await update({
        user: userData,
      });
      router.replace(rawReturnUrl ?? "/");
    } catch (error) {
      console.error("Failed to update session:", error);
      toast.error("Failed to update session. Please try signing in instead.");
    }
  };

  return (
    <div className="flex overflow-hidden">
      <div className="w-full flex flex-col items-center justify-center bg-background p-8 overflow-y-auto">
        {/* Mobile/Tablet Card */}
        <Card className="w-full max-w-md ">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold">Create Your Boost Account</CardTitle>
            <CardDescription>
              Get started with Boost and unlock your next steps in minutes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Email Fields */}
                <div className="space-y-4">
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
                </div>

                {/* Personal Information */}
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>First Name</FormLabel>
                          <FormControl>
                            <Input placeholder="First Name" {...field} className="w-full" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="lastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Last Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Last Name" {...field} className="w-full" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  className="w-full"
                  disabled={form.formState.isSubmitting}
                  size="lg"
                >
                  {form.formState.isSubmitting ? "Creating Account..." : "Create Account"}
                </Button>

                {/* Sign In Link */}
                <div className="text-center text-sm text-muted-foreground">
                  Already have an account?{" "}
                  <Link
                    href={`/auth/sign-in?${searchParams.toString()}`}
                    className="text-primary underline hover:no-underline"
                  >
                    Sign in
                  </Link>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        <div className="w-full max-w-md mt-4">
          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="ghost" className="text-muted-foreground w-full">
                  <Eye className="h-4 w-4 mr-2" />
                  View Sample Results
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl min-w-screen md:min-w-[500px] lg:min-w-[700px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Sample Journey Results</DialogTitle>
                  <DialogDescription>
                    See what personalized recommendations and action plans look like for founders
                    who complete their journey assessment.
                  </DialogDescription>
                </DialogHeader>
                <div className="mt-4 rounded-lg overflow-hidden shadow-lg bg-muted flex items-center justify-center">
                  <SampleResult />
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>
    </div>
  );
}

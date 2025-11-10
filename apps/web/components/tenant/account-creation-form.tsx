"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { signUp } from "app/actions/auth/signUp";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { Input } from "components/ui/input";
import { isErr } from "models/error/utils";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";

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
 * Renders the account creation form used by anonymous users to create a profile and update their session.
 *
 * @returns A React element containing the account creation form and related UI controls.
 */
export function AccountCreationForm() {
  const searchParams = useSearchParams();
  const { update } = useSession();

  const form = useForm<CreateAccountFormData>({
    resolver: zodResolver(createAccountSchema),
    defaultValues: {
      email: "",
      firstName: "",
      lastName: "",
    },
  });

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
    } catch (error) {
      console.error("Failed to update session:", error);
      toast.error("Failed to update session. Please try signing in instead.");
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-background to-muted p-4">
      <div className="max-w-4xl mx-auto space-y-6 py-8">
        <Card className="w-full max-w-2xl mx-auto">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-balance">
              Tell us about yourself
            </CardTitle>
            <CardDescription className="text-base text-pretty">
              This will help us personalize your journey results and contact you with next steps.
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
                            className="w-full bg-white/90 backdrop-blur-sm border-white/20"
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
                            <Input
                              placeholder="First Name"
                              {...field}
                              className="w-full bg-white/90 backdrop-blur-sm border-white/20"
                            />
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
                            <Input
                              placeholder="Last Name"
                              {...field}
                              className="w-full bg-white/90 backdrop-blur-sm border-white/20"
                            />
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
                  {form.formState.isSubmitting ? "Creating Profile..." : "Create Profile"}
                </Button>

                {/* Sign In Link */}
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">
                    Already have a profile?{" "}
                    <Link
                      href={`/auth/sign-in?${searchParams.toString()}`}
                      className="text-primary underline hover:no-underline"
                    >
                      Sign in
                    </Link>
                  </p>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Calendar, CheckCircle, CheckCircle2, Clock, Target } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { Input } from "components/ui/input";
// import { isErr } from "models/error/utils";
import { signUp } from "app/actions/auth/signUp";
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

// Sample data for the preview section
const sampleRecommendation = {
  rank: 1,
  title: "Develop Your Customer Discovery Process",
  summary:
    "Build a systematic approach to understanding your target market and validating your business idea before investing heavily in development.",
  reasons: [
    "Reduces risk of building something nobody wants",
    "Helps you identify the right customer segments",
    "Provides data-driven insights for product decisions",
  ],
  program: {
    name: "Customer Discovery Workshop",
    summary: "A 4-week intensive program teaching proven customer discovery methodologies",
    location: "Online",
    deadline: "Next cohort starts March 15th",
  },
};

const sampleTodos = [
  {
    rank: 1,
    title: "Conduct 10 customer interviews",
    description: "Interview potential customers to understand their pain points and needs",
    dueDate: "Within 2 weeks",
  },
  {
    rank: 2,
    title: "Create customer personas",
    description: "Document your ideal customer profiles based on interview insights",
    dueDate: "Within 3 weeks",
  },
];

const sampleCheckpoints = [
  {
    title: "Complete Customer Discovery Phase",
    summary: "Successfully interview 10+ customers and document key insights",
    targetDate: "End of Month 1",
  },
  {
    title: "Validate Core Value Proposition",
    summary: "Confirm that your solution addresses real customer pain points",
    targetDate: "End of Month 2",
  },
];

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
    <div className="h-screen flex overflow-hidden">
      {/* Left side - Preview section with boost blue background */}
      <div className="hidden xl:flex xl:w-2/3 bg-linear-to-br from-blue-600 to-blue-800 text-white p-6 flex-col justify-center">
        <div className="max-w-5xl mx-auto space-y-4">
          <div className="text-center mb-6">
            <h1 className="text-4xl font-bold mb-3">Welcome to Boost</h1>
            <p className="text-xl text-blue-100">
              Here's what you'll get with your personalized entrepreneurial journey assessment
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            {/* Left Column - Recommendation & Program */}
            <Card className="bg-white/20 backdrop-blur-sm border-white/30 shadow-lg flex flex-col h-full">
              <CardHeader className="pb-4">
                <div className="flex items-start gap-3">
                  <div className="shrink-0">
                    <Target className="h-6 w-6 text-blue-100" />
                  </div>
                  <div className="flex-1 space-y-3">
                    <Badge className="bg-blue-600 text-white shadow-md">Priority 1</Badge>
                    <CardTitle className="text-lg text-white font-bold">
                      {sampleRecommendation.title}
                    </CardTitle>
                    <CardDescription className="text-sm text-blue-50">
                      {sampleRecommendation.summary}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0 flex-1 flex flex-col">
                <div className="space-y-6 flex-1">
                  <div className="space-y-3">
                    <h4 className="font-semibold text-xs uppercase tracking-wide text-blue-100">
                      Why this matters:
                    </h4>
                    <ul className="space-y-2">
                      {sampleRecommendation.reasons.map((reason, index) => (
                        <li key={index} className="flex items-start gap-2 text-xs text-blue-50">
                          <CheckCircle className="h-3 w-3 text-blue-100 mt-0.5 shrink-0" />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-3">
                    <h4 className="font-semibold text-xs uppercase tracking-wide text-blue-100">
                      Recommended Program:
                    </h4>
                    <div className="p-4 rounded-lg bg-white/10 border border-white/20">
                      <h5 className="font-bold text-white text-sm mb-2">
                        {sampleRecommendation.program.name}
                      </h5>
                      <p className="text-xs text-blue-50 mb-3">
                        {sampleRecommendation.program.summary}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Badge
                          variant="outline"
                          className="text-xs bg-white/20 border-white/30 text-blue-50"
                        >
                          <Calendar className="h-2 w-2 mr-1" />
                          {sampleRecommendation.program.deadline}
                        </Badge>
                        <Badge
                          variant="outline"
                          className="text-xs bg-white/20 border-white/30 text-blue-50"
                        >
                          Online
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Right Column - Action Items & Milestones */}
            <div className="space-y-4">
              {/* Action Items */}
              <Card className="bg-white/20 backdrop-blur-sm border-white/30 shadow-lg">
                <CardHeader className="pb-1">
                  <CardTitle className="flex items-center gap-2 text-white text-sm font-bold">
                    <Target className="h-4 w-4 text-blue-100" />
                    Your Action Items
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0 space-y-1">
                  {sampleTodos.map((todo) => (
                    <div
                      key={todo.rank}
                      className="p-2 rounded-lg bg-white/10 border border-white/20"
                    >
                      <div className="flex items-start gap-2">
                        <div className="shrink-0 w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold shadow-md">
                          {todo.rank}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-white text-xs mb-1">{todo.title}</h3>
                          <p className="text-xs text-blue-50 mb-1">{todo.description}</p>
                          <Badge
                            variant="outline"
                            className="text-xs bg-white/20 border-white/30 text-blue-50"
                          >
                            <Clock className="h-2 w-2 mr-1" />
                            Due {todo.dueDate}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Checkpoints */}
              <Card className="bg-white/20 backdrop-blur-sm border-white/30 shadow-lg">
                <CardHeader className="pb-1">
                  <CardTitle className="flex items-center gap-2 text-white text-sm font-bold">
                    <CheckCircle2 className="h-4 w-4 text-green-200" />
                    Upcoming Milestones
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0 space-y-1">
                  {sampleCheckpoints.map((checkpoint, index) => (
                    <div key={index} className="p-2 rounded-lg bg-white/10 border border-white/20">
                      <div className="flex items-start gap-2">
                        <div className="shrink-0 w-5 h-5 bg-green-600 text-white rounded-full flex items-center justify-center shadow-md">
                          <CheckCircle2 className="h-3 w-3" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-white text-xs mb-1">
                            {checkpoint.title}
                          </h3>
                          <p className="text-xs text-blue-50 mb-1">{checkpoint.summary}</p>
                          <Badge
                            variant="outline"
                            className="text-xs bg-white/20 border-white/30 text-blue-50"
                          >
                            <Calendar className="h-2 w-2 mr-1" />
                            Target: {checkpoint.targetDate}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="w-full xl:w-1/3 flex items-center justify-center bg-background p-8 overflow-y-auto">
        {/* Mobile/Tablet Card */}
        <Card className="w-full max-w-md xl:hidden">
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

        {/* Desktop Minimal Form */}
        <div className="hidden xl:block w-full max-w-md space-y-8">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-foreground mb-2">Create Your Boost Account</h1>
            <p className="text-muted-foreground mb-4">
              Get started with Boost and unlock your next steps in minutes
            </p>
          </div>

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
                {form.formState.isSubmitting ? "Creating Account..." : "Create Account"}
              </Button>

              {/* Sign In Link */}
              <div className="text-center">
                <p className="text-sm text-muted-foreground">
                  Already have an account?{" "}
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
        </div>
      </div>
    </div>
  );
}

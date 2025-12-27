"use client";

import { EMPTY_UUID } from "@boost/config";
import { zodResolver } from "@hookform/resolvers/zod";
import { onboardTenant } from "app/actions/admin/onboardTenant";
import { useAdmin } from "components/admin/admin-context";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { Input } from "components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { Plus, X } from "lucide-react";
import { isErr } from "models/error/utils";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";

// ─────────────────────────────────────────────────────────────────────────────
// Validation Schema
// ─────────────────────────────────────────────────────────────────────────────
const tenantEmailsSchema = z.object({
  email: z.email("Invalid email address").or(z.literal("")),
});
const onboardTenantSchema = z.object({
  slug: z
    .string()
    .min(1, "Slug is required")
    .max(50, "Slug must be fewer than 50 characters")
    .regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers, and hyphens"),
  displayName: z
    .string()
    .min(1, "Display name is required")
    .max(100, "Display name must be fewer than 100 characters"),
  plan: z.enum(["free", "pilot", "paid", "enterprise"]),
  state: z.enum(["active", "suspended"]),
  tenantEmails: z.array(tenantEmailsSchema),
  country_code: z
    .string()
    .min(1, "Country code is required")
    .max(2, "Country code must be 2 characters"),
  region_code: z
    .string()
    .min(1, "Region code is required")
    .max(10, "Region code must be fewer than 10 characters"),
  zip_code: z
    .string()
    .min(1, "Zip code is required")
    .max(20, "Zip code must be fewer than 20 characters"),
  city: z.string().min(1, "City is required").max(100, "City must be fewer than 100 characters"),
  defaultFormId: z.uuid().optional(),
});

type OnboardTenantFormData = z.infer<typeof onboardTenantSchema>;

/**
 * Renders the admin onboarding form for creating a new tenant.
 *
 * Validates input, maps server-side field validation errors back to form fields, and surfaces non-field server errors as a global error message.
 *
 * @returns A React element containing the onboarding form UI.
 */
export default function AdminOnboardTenant() {
  const router = useRouter();
  const { defaultForms } = useAdmin();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<OnboardTenantFormData>({
    resolver: zodResolver(onboardTenantSchema),
    defaultValues: {
      slug: "",
      displayName: "",
      plan: "pilot",
      state: "active",
      tenantEmails: [{ email: "" }],
      country_code: "US",
      region_code: "MI",
      zip_code: "",
      city: "",
      defaultFormId: EMPTY_UUID,
    },
  });

  const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: "tenantEmails",
  });

  const onSubmit = async (data: OnboardTenantFormData) => {
    setServerError(null);

    // Clean up empty strings and filter out EMPTY_UUID for defaultFormId
    const cleanedData = {
      ...data,
      tenantEmails: data.tenantEmails.map(({ email }) => email).filter((email) => email !== ""),
      defaultFormId: data.defaultFormId === EMPTY_UUID ? undefined : data.defaultFormId,
    };

    const result = await onboardTenant(cleanedData);

    if (isErr(result)) {
      if (result.error.code === "VALIDATION") {
        // Set field-specific validation errors
        if (result.error.fieldErrors) {
          Object.entries(result.error.fieldErrors).forEach(([field, message]) => {
            form.setError(field as keyof OnboardTenantFormData, { message: message as string });
          });
        }
      } else {
        // Set general server error
        setServerError(result.error.message);
      }
      return;
    }
  };

  const onAddTenantEmail = () => {
    append({ email: "" });
  };

  const onRemoveTenantEmail = (index: number) => {
    if (fields.length === 1) {
      update(index, { email: "" });
    } else {
      remove(index);
    }
  };

  return (
    <div className="container mx-auto py-8 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Onboard New Tenant</CardTitle>
          <CardDescription>
            Create a new tenant with default branding, domain, and intake form
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Basic Information</h3>

                <FormField
                  control={form.control}
                  name="slug"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tenant Slug</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="my-company"
                          {...field}
                          onChange={(e) => {
                            // Auto-convert to lowercase and replace spaces with hyphens
                            const value = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-");
                            field.onChange(value);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                      <p className="text-sm text-muted-foreground">
                        Used in URLs and must be unique. Only lowercase letters, numbers, and
                        hyphens allowed.
                      </p>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="displayName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Display Name</FormLabel>
                      <FormControl>
                        <Input placeholder="My Company Inc." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p>Tenant Emails (Optional)</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={onAddTenantEmail}
                      className="flex items-center gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      Add Email
                    </Button>
                  </div>
                  {fields.map((field, index) => (
                    <FormField
                      key={field.id}
                      control={form.control}
                      name={`tenantEmails.${index}.email`}
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex gap-2">
                            <FormControl>
                              <Input placeholder="admin@mycompany.com" {...field} />
                            </FormControl>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => onRemoveTenantEmail(index)}
                              className="px-3"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ))}
                  <p className="text-sm text-muted-foreground">Contact emails for this tenant</p>
                </div>
              </div>

              {/* Location Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Location Information</h3>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="country_code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Country Code</FormLabel>
                        <FormControl>
                          <Input placeholder="US" {...field} />
                        </FormControl>
                        <FormMessage />
                        <p className="text-sm text-muted-foreground">
                          Two-letter country code (e.g., US, CA, GB)
                        </p>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="region_code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Region Code</FormLabel>
                        <FormControl>
                          <Input placeholder="MI" {...field} />
                        </FormControl>
                        <FormMessage />
                        <p className="text-sm text-muted-foreground">
                          State/province code (e.g., CA, NY, ON)
                        </p>
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>City</FormLabel>
                        <FormControl>
                          <Input placeholder="San Francisco" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="zip_code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Zip Code</FormLabel>
                        <FormControl>
                          <Input placeholder="94105" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Configuration */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Configuration</h3>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="plan"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Plan</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select plan" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="free">Free</SelectItem>
                            <SelectItem value="pilot">Pilot</SelectItem>
                            <SelectItem value="paid">Paid</SelectItem>
                            <SelectItem value="enterprise">Enterprise</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="state"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>State</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select state" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="suspended">Suspended</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="defaultFormId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Default Form</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select default form" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value={EMPTY_UUID}>No Default Form</SelectItem>
                          {defaultForms.map((form) => (
                            <SelectItem key={form.id} value={form.id}>
                              {form.name} - v{form.version}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {serverError && (
                <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">{serverError}</div>
              )}

              <div className="flex gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={form.formState.isSubmitting} className="flex-1">
                  {form.formState.isSubmitting ? "Creating Tenant..." : "Create Tenant"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

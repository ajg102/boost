"use client";

import type { FounderProfile } from "@boost/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { updateFounderProfile } from "app/actions/founders/updateFounderProfile";
import { Button } from "components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { Input } from "components/ui/input";
import { Textarea } from "components/ui/textarea";
import { ErrorCode } from "models/error/types";
import { isErr } from "models/error/utils";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const demographicsSchema = z.object({
  gender: z.string().nullable(),
  ethnicity: z.string().nullable(),
  education: z.string().nullable(),
  country_code: z.string().nullable(),
  region_code: z.string().nullable(),
  city: z.string().nullable(),
  zip_code: z.string().nullable(),
  address: z.string().nullable(),
  phone_number: z.string().nullable(),
  date_of_birth: z.string().nullable(),
});

type DemographicsFormData = z.infer<typeof demographicsSchema>;

interface FounderDemographicsTabProps {
  profile: FounderProfile;
  tenantSlug: string;
}

export function FounderDemographicsTab({ profile, tenantSlug }: FounderDemographicsTabProps) {
  const form = useForm<DemographicsFormData>({
    resolver: zodResolver(demographicsSchema),
    defaultValues: {
      gender: profile.gender ?? "",
      ethnicity: profile.ethnicity ?? "",
      education: profile.education ?? "",
      country_code: profile.country_code ?? "",
      region_code: profile.region_code ?? "",
      city: profile.city ?? "",
      zip_code: profile.zip_code ?? "",
      address: profile.address ?? "",
      phone_number: profile.phone_number ?? "",
      date_of_birth: profile.date_of_birth
        ? new Date(profile.date_of_birth).toISOString().split("T")[0]
        : "",
    },
  });

  const onSubmit = async (data: DemographicsFormData) => {
    // Parse date string to avoid timezone issues
    // Date input returns YYYY-MM-DD, parse it as local date at midnight
    let dateOfBirth: Date | null = null;
    if (data.date_of_birth) {
      const [year, month, day] = data.date_of_birth.split("-").map(Number);
      dateOfBirth = new Date(year, month - 1, day);
    }

    const result = await updateFounderProfile({
      tenantSlug,
      profileId: profile.id,
      updates: {
        gender: data.gender || null,
        ethnicity: data.ethnicity || null,
        education: data.education || null,
        country_code: data.country_code || null,
        region_code: data.region_code || null,
        city: data.city || null,
        zip_code: data.zip_code || null,
        address: data.address || null,
        phone_number: data.phone_number || null,
        date_of_birth: dateOfBirth,
      },
    });

    if (isErr(result)) {
      if (result.error.code === ErrorCode.VALIDATION && result.error.fieldErrors) {
        Object.entries(result.error.fieldErrors).forEach(([field, message]) => {
          form.setError(field as keyof DemographicsFormData, {
            type: "manual",
            message: message as string,
          });
        });
      }
      toast.error(result.error.message || "Failed to update demographics");
      return;
    }

    toast.success("Demographics updated successfully");
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Demographics</CardTitle>
          <Button type="submit" form="demographics-form">
            Save Changes
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form id="demographics-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <FormField
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Gender</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="ethnicity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ethnicity</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="education"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Education</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} type="tel" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="date_of_birth"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date of Birth</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} type="date" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="country_code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Country Code</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} maxLength={3} />
                    </FormControl>
                    <FormMessage />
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
                      <Input {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>City</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} />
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
                      <Input {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address</FormLabel>
                  <FormControl>
                    <Textarea {...field} value={field.value || ""} rows={3} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

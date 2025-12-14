"use client";

import type { FounderVenture } from "@boost/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { createFounderVenture } from "app/actions/founders/createFounderVenture";
import { updateFounderVenture } from "app/actions/founders/updateFounderVenture";
import { Button } from "components/ui/button";
import { Checkbox } from "components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { Input } from "components/ui/input";
import { Textarea } from "components/ui/textarea";
import { ErrorCode } from "models/error/types";
import { isErr } from "models/error/utils";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const ventureSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().nullable().optional(),
  website_url: z.string().nullable().optional(),
  industry: z.string().nullable().optional(),
  industry_category: z.string().nullable().optional(),
  business_type: z.string().nullable().optional(),
  company_stage: z.string().nullable().optional(),
  company_size: z.string().nullable().optional(),
  revenue_range: z.string().nullable().optional(),
  funding_stage: z.string().nullable().optional(),
  funding_amount_range: z.string().nullable().optional(),
  country_code: z.string().nullable().optional(),
  region_code: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  revenue_model: z.string().nullable().optional(),
  customer_count_range_min: z.number().nullable().optional(),
  customer_count_range_max: z.number().nullable().optional(),
  has_traction: z.boolean().nullable().optional(),
  traction_description: z.string().nullable().optional(),
  founded_year: z.string().nullable().optional(),
});

type VentureFormData = z.infer<typeof ventureSchema>;

interface FounderVentureFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenantSlug: string;
  founderProfileId: string;
  venture?: FounderVenture | null;
  initialData?: Partial<VentureFormData>;
  onSuccess?: (venture?: FounderVenture) => void;
}

export function FounderVentureForm({
  open,
  onOpenChange,
  tenantSlug,
  founderProfileId,
  venture,
  initialData,
  onSuccess,
}: FounderVentureFormProps) {
  const form = useForm<VentureFormData>({
    resolver: zodResolver(ventureSchema),
    defaultValues: {
      name: "",
      description: "",
      website_url: "",
      industry: "",
      industry_category: "",
      business_type: "",
      company_stage: "",
      company_size: "",
      revenue_range: "",
      funding_stage: "",
      funding_amount_range: "",
      country_code: "",
      region_code: "",
      city: "",
      revenue_model: "",
      customer_count_range_min: undefined,
      customer_count_range_max: undefined,
      has_traction: false,
      traction_description: "",
      founded_year: "",
    },
  });

  // Update form values when venture, initialData, or dialog open state changes
  useEffect(() => {
    if (!open) {
      // Reset form when dialog closes
      form.reset({
        name: "",
        description: "",
        website_url: "",
        industry: "",
        industry_category: "",
        business_type: "",
        company_stage: "",
        company_size: "",
        revenue_range: "",
        funding_stage: "",
        funding_amount_range: "",
        country_code: "",
        region_code: "",
        city: "",
        revenue_model: "",
        customer_count_range_min: undefined,
        customer_count_range_max: undefined,
        has_traction: false,
        traction_description: "",
        founded_year: "",
      });
      return;
    }

    const data =
      initialData ||
      (venture
        ? {
            name: venture.name || "",
            description: venture.description || "",
            website_url: venture.website_url || "",
            industry: venture.industry || "",
            industry_category: venture.industry_category || "",
            business_type: venture.business_type || "",
            company_stage: venture.company_stage || "",
            company_size: venture.company_size || "",
            revenue_range: venture.revenue_range || "",
            funding_stage: venture.funding_stage || "",
            funding_amount_range: venture.funding_amount_range || "",
            country_code: venture.country_code || "",
            region_code: venture.region_code || "",
            city: venture.city || "",
            revenue_model: venture.revenue_model || "",
            customer_count_range_min: venture.customer_count_range_min ?? undefined,
            customer_count_range_max: venture.customer_count_range_max ?? undefined,
            has_traction: venture.has_traction || false,
            traction_description: venture.traction_description || "",
            founded_year: venture.founded_year
              ? new Date(venture.founded_year).getFullYear().toString()
              : "",
          }
        : {
            name: "",
            description: "",
            website_url: "",
            industry: "",
            industry_category: "",
            business_type: "",
            company_stage: "",
            company_size: "",
            revenue_range: "",
            funding_stage: "",
            funding_amount_range: "",
            country_code: "",
            region_code: "",
            city: "",
            revenue_model: "",
            customer_count_range_min: undefined,
            customer_count_range_max: undefined,
            has_traction: false,
            traction_description: "",
            founded_year: "",
          });

    form.reset(data);
  }, [venture, initialData, form, open]);

  const onSubmit = async (data: VentureFormData) => {
    // Parse founded_year as a local date to avoid timezone issues
    let foundedYear: Date | null = null;
    if (data.founded_year) {
      const year = parseInt(data.founded_year);
      if (!isNaN(year)) {
        foundedYear = new Date(year, 0, 1); // January 1st in local timezone
      }
    }

    const ventureData = {
      ...data,
      founded_year: foundedYear,
    };

    let result;
    if (venture) {
      result = await updateFounderVenture({
        tenantSlug,
        ventureId: venture.id,
        updates: ventureData,
      });
    } else {
      result = await createFounderVenture({
        tenantSlug,
        founderProfileId,
        venture: ventureData,
      });
    }

    if (isErr(result)) {
      if (result.error.code === ErrorCode.VALIDATION && result.error.fieldErrors) {
        Object.entries(result.error.fieldErrors).forEach(([field, message]) => {
          form.setError(field as keyof VentureFormData, {
            type: "manual",
            message: message as string,
          });
        });
      }
      toast.error(result.error.message || "Failed to save venture");
      return;
    }

    toast.success(venture ? "Venture updated successfully" : "Venture created successfully");
    form.reset();
    onOpenChange(false);

    // Return the created/updated venture for optimistic updates
    if (result.data?.venture) {
      onSuccess?.(result.data.venture);
    } else {
      onSuccess?.();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{venture ? "Edit Venture" : "Add Venture"}</DialogTitle>
          <DialogDescription>
            {venture
              ? "Update the venture information below."
              : "Enter the details for the new venture."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name *</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea {...field} value={field.value || ""} rows={3} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="website_url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Website URL</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} type="url" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="industry"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Industry</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="industry_category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Industry Category</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="business_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Business Type</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="company_stage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Stage</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="company_size"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Size</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="revenue_range"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Revenue Range</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="revenue_model"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Revenue Model</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="funding_stage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Funding Stage</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="funding_amount_range"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Funding Amount Range</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} />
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
                name="customer_count_range_min"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Count (Min)</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        value={field.value ?? ""}
                        type="number"
                        onChange={(e) =>
                          field.onChange(e.target.value ? parseInt(e.target.value) : undefined)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="customer_count_range_max"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Count (Max)</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        value={field.value ?? ""}
                        type="number"
                        onChange={(e) =>
                          field.onChange(e.target.value ? parseInt(e.target.value) : undefined)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="founded_year"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Founded Year</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        value={field.value || ""}
                        type="number"
                        min="1900"
                        max={new Date().getFullYear()}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="has_traction"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox checked={field.value ?? false} onCheckedChange={field.onChange} />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Has Traction</FormLabel>
                  </div>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="traction_description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Traction Description</FormLabel>
                  <FormControl>
                    <Textarea {...field} value={field.value || ""} rows={3} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit">{venture ? "Update" : "Create"}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

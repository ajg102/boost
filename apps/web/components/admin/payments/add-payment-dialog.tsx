"use client";

import type { TenantPaymentCurrent } from "@boost/types";
import { createPayment } from "app/actions/admin/payments/createPayment";
import { Button } from "components/ui/button";
import { DatePicker } from "components/ui/date-picker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { Input } from "components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { Plus } from "lucide-react";
import { isErr } from "models/error/utils";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useAdmin } from "../admin-context";

interface FormData {
  tenant_id: string;
  plan: "free" | "pilot" | "paid" | "enterprise";
  state: "active" | "suspended";
  subscription_id?: string;
  payment_provider?: string;
  billing_email?: string;
  payment_status?: "active" | "past_due" | "canceled" | "trialing" | "unpaid" | "incomplete";
  current_period_start?: string;
  current_period_end?: string;
  canceled_at?: string;
  trial_end?: string;
}

interface AddPaymentDialogProps {
  tenantId?: string;
  tenant?: TenantPaymentCurrent;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

/**
 * Convert a Date (or null/undefined) into a string formatted as `YYYY-MM-DD` for form inputs.
 *
 * Uses local date components to avoid UTC timezone shifts that can change the displayed day.
 *
 * @param date - The date to format; may be `null` or `undefined`.
 * @returns A `YYYY-MM-DD` string representing `date` in local time, or an empty string if `date` is falsy.
 */
function formatDateForInput(date: Date | null | undefined): string {
  if (!date) return "";
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Renders a dialog form for creating a payment record, supporting both controlled and uncontrolled open state.
 *
 * Prefills fields when a `tenant` is provided, disables tenant selection when `tenantId` or `tenant` is set,
 * and optionally renders a trigger when used uncontrolled.
 *
 * @param tenantId - Optional tenant id to preselect and disable tenant selection
 * @param tenant - Optional tenant object whose values are used to prefill the form
 * @param open - Controlled open state for the dialog
 * @param onOpenChange - Callback invoked when the dialog open state changes
 * @param trigger - Optional custom trigger element rendered when the component is used uncontrolled
 * @returns The dialog element that contains the payment creation form
 */
export function AddPaymentDialog({
  tenantId,
  tenant,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  trigger,
}: AddPaymentDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const router = useRouter();
  const { tenants } = useAdmin();

  // Use controlled or internal state
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = controlledOnOpenChange || setInternalOpen;

  // Get default values from tenant if provided
  const getDefaultValues = useCallback((): FormData => {
    if (tenant) {
      return {
        tenant_id: tenant.id,
        plan: tenant.plan,
        state: tenant.state,
        subscription_id: tenant.subscription_id || "",
        payment_provider: tenant.payment_provider || "",
        billing_email: tenant.billing_email || "",
        payment_status: tenant.payment_status || undefined,
        current_period_start: formatDateForInput(tenant.current_period_start),
        current_period_end: formatDateForInput(tenant.current_period_end),
        canceled_at: formatDateForInput(tenant.canceled_at),
        trial_end: formatDateForInput(tenant.trial_end),
      };
    }
    return {
      tenant_id: tenantId || "",
      plan: "pilot",
      state: "active",
      subscription_id: "",
      payment_provider: "",
      billing_email: "",
      payment_status: undefined,
      current_period_start: "",
      current_period_end: "",
      canceled_at: "",
      trial_end: "",
    };
  }, [tenant, tenantId]);

  const form = useForm<FormData>({
    defaultValues: getDefaultValues(),
  });

  useEffect(() => {
    if (open) {
      form.reset(getDefaultValues());
    }
  }, [open, form.reset, getDefaultValues]);

  const {
    handleSubmit,
    control,
    reset,
    watch,
    formState: { isSubmitting },
  } = form;

  // Watch period start date to validate period end
  const periodStart = watch("current_period_start");

  const onSubmit = async (data: FormData) => {
    const result = await createPayment({
      tenant_id: data.tenant_id,
      plan: data.plan,
      state: data.state,
      subscription_id: data.subscription_id || null,
      payment_provider: data.payment_provider || null,
      billing_email: data.billing_email || null,
      payment_status: data.payment_status || null,
      current_period_start: data.current_period_start || null,
      current_period_end: data.current_period_end || null,
      canceled_at: data.canceled_at || null,
      trial_end: data.trial_end || null,
    });

    if (isErr(result)) {
      // Handle validation errors - set field-specific errors
      if (result.error.code === "VALIDATION" && result.error.fieldErrors) {
        Object.entries(result.error.fieldErrors).forEach(([field, message]) => {
          form.setError(field as keyof FormData, { message: message as string });
        });
        return;
      }

      toast.error(result.error.message, {
        description: `Request ID: ${result.error.correlationId}`,
        dismissible: true,
      });
      return;
    }

    toast.success("Payment record created successfully");
    reset();
    setOpen(false);
    router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {controlledOpen === undefined && (
        <>
          {trigger ? (
            <DialogTrigger asChild>{trigger}</DialogTrigger>
          ) : (
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-1" /> Add Payment Record
              </Button>
            </DialogTrigger>
          )}
        </>
      )}
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto p-0">
        <DialogHeader className="sticky top-0 bg-background z-10 border-b p-4">
          <DialogTitle>Create Payment Record</DialogTitle>
          <DialogDescription>
            Create a new payment record for a tenant. This will close the current payment record and
            create a new one (SCD2).
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form id="payment-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-4">
            <FormField
              control={control}
              name="tenant_id"
              rules={{ required: "Tenant is required" }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tenant</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                    disabled={!!tenantId || !!tenant}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select tenant" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {tenants.map((tenant) => (
                        <SelectItem key={tenant.id} value={tenant.id}>
                          {tenant.display_name} ({tenant.slug})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={control}
                name="plan"
                rules={{ required: "Plan is required" }}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Plan</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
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
                control={control}
                name="state"
                rules={{ required: "State is required" }}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>State</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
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
              control={control}
              name="payment_provider"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment Provider</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g., stripe, check" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name="subscription_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subscription ID</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Subscription ID or Contract Link" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name="billing_email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Billing Email</FormLabel>
                  <FormControl>
                    <Input {...field} type="email" placeholder="billing@example.com" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name="payment_status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment Status</FormLabel>
                  <Select
                    onValueChange={(value) => field.onChange(value === "none" ? undefined : value)}
                    value={field.value || "none"}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="active">Paid</SelectItem>
                      <SelectItem value="past_due">Past Due</SelectItem>
                      <SelectItem value="canceled">Canceled</SelectItem>
                      <SelectItem value="trialing">Trialing</SelectItem>
                      <SelectItem value="unpaid">Unpaid</SelectItem>
                      <SelectItem value="incomplete">Incomplete</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={control}
                name="current_period_start"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Period Start</FormLabel>
                    <FormControl>
                      <DatePicker
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="Pick a date"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={control}
                name="current_period_end"
                render={({ field }) => {
                  // Convert period start string to Date for minDate constraint
                  const minDate = periodStart
                    ? (() => {
                        const [year, month, day] = periodStart.split("-").map(Number);
                        return new Date(year, month - 1, day);
                      })()
                    : undefined;

                  return (
                    <FormItem className="flex flex-col">
                      <FormLabel>Period End</FormLabel>
                      <FormControl>
                        <DatePicker
                          value={field.value}
                          onChange={field.onChange}
                          placeholder="Pick a date"
                          minDate={minDate}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={control}
                name="canceled_at"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Canceled At</FormLabel>
                    <FormControl>
                      <DatePicker
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="Pick a date"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={control}
                name="trial_end"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Trial End</FormLabel>
                    <FormControl>
                      <DatePicker
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="Pick a date"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </form>
          <DialogFooter className="sticky bottom-0 bg-background p-4 z-10 border-t flex items-center justify-end">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button form="payment-form" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create Payment Record"}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

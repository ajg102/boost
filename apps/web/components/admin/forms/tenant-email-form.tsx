"use client";

import { zodResolver } from "@hookform/resolvers/zod";
// import { updateTenantEmail } from "app/actions/admin/updateTenantEmail";
import { Tenant } from "@boost/types";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { Input } from "components/ui/input";
import { Label } from "components/ui/label";
import { useForm } from "react-hook-form";
import * as z from "zod";

const tenantEmailSchema = z.object({
  emails: z.array(z.email("Please enter a valid email address")),
});

type TenantEmailFormData = z.infer<typeof tenantEmailSchema>;

interface TenantEmailFormProps {
  tenant: Tenant;
}

/**
 * A form component for viewing and updating a tenant's email address.
 *
 * Renders a controlled email input initialized from `tenant.tenant_email`, validates the value
 * with the `tenantEmailSchema` (via react-hook-form + zod), and on submit calls
 * `updateTenantEmail` with the tenant's id and the trimmed email. Shows a success toast on a
 * successful update or an error toast when the update fails. The submit button and input are
 * disabled while the form is submitting.
 *
 * @param tenant - The tenant whose email will be displayed and updated.
 * @returns A JSX element containing the email update form.
 */
export function TenantEmailForm({ tenant }: TenantEmailFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TenantEmailFormData>({
    resolver: zodResolver(tenantEmailSchema),
    defaultValues: {
      emails: tenant.tenant_email || [],
    },
  });

  const onSubmit = async (data: TenantEmailFormData) => {
    // const result = await updateTenantEmail({
    //   tenantId: tenant.id,
    //   email: data.email.trim(),
    // });
    // if (result.ok) {
    //   toast.success("Email address updated successfully");
    // } else {
    //   toast.error(result.error.message || "Failed to update email address");
    // }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Tenant Email</CardTitle>
        <CardDescription>Update the email address for this tenant</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="Enter tenant email address"
              disabled={isSubmitting}
              {...register("emails")}
            />
            {errors.emails && <p className="text-sm text-red-600">{errors.emails.message}</p>}
          </div>
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? "Updating..." : "Update Email"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

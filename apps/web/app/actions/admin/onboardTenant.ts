"use server";

import { INTAKE } from "@boost/config";
import { initDao, knex } from "@boost/db";
import { Form, Tenant, TenantBrand } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import type { Err, Ok } from "models/error/types";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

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
  tenantEmail: z.array(z.email()).optional(),
});

export type OnboardTenantInput = z.infer<typeof onboardTenantSchema>;

export interface OnboardTenantResult {
  tenant: Tenant;
  tenantBrand: TenantBrand;
  intakeForm: Form;
}

/**
 * Create a new tenant and initialize its default brand, primary domain, intake form, and form fields.
 *
 * Validates input, enforces admin authorization, and performs all database operations inside a single transaction.
 *
 * @param input - Onboarding values including slug, displayName, plan, state, optional crmProvider, and optional tenantEmail
 * @returns Redirects to the new tenant's overview page
 * @throws AppError.badRequest if the provided tenant slug already exists
 */
export async function onboardTenant(
  input: OnboardTenantInput
): Promise<Ok<OnboardTenantResult> | Err> {
  return safeAction<OnboardTenantResult>(async () => {
    const session = await auth();
    if (!session?.user.isAdmin) {
      return AppError.unauthorized("You are not authorized to onboard a tenant");
    }

    const validatedInput = onboardTenantSchema.parse(input);

    const result = await knex.transaction(async (trx) => {
      const dao = initDao(trx);

      // Check if slug already exists
      const existingTenant = await dao.tenant.getTenantBySlug(validatedInput.slug, trx);

      if (existingTenant) {
        return AppError.badRequest("Tenant slug already exists");
      }

      // 1. Create tenant
      console.log("Creating tenant", validatedInput);
      const tenant = await dao.tenant.create(
        {
          slug: validatedInput.slug,
          display_name: validatedInput.displayName,
          plan: validatedInput.plan,
          state: validatedInput.state,
          tenant_email: validatedInput.tenantEmail || [],
          country_code: "US",
          region_code: "MI",
          city: "Not specified",
          zip_code: "11111",
        },
        trx
      );

      // 2. Create default tenant brand
      const tenantBrand = await dao.tenantBrand.create(
        {
          tenant_id: tenant.id,
          theme_json: {
            colors: {
              primary: "#3b82f6",
              secondary: "#64748b",
              accent: "#f59e0b",
              background: "#ffffff",
              foreground: "#0f172a",
              muted: "#f1f5f9",
              "muted-foreground": "#64748b",
              border: "#e2e8f0",
              input: "#ffffff",
              ring: "#3b82f6",
            },
            fonts: {
              heading: "Inter",
              body: "Inter",
            },
            borderRadius: "0.5rem",
          },
          logo_url: null,
        },
        trx
      );

      // 3. Create intake form
      const intakeForm = await dao.form.create(
        {
          tenant_id: tenant.id,
          slug: "intake",
          title: "Business Intake Form",
          description: "Comprehensive business assessment to understand your needs and goals",
          version: 1,
          state: "published",
          schema_json: {},
        },
        trx
      );

      // 5. Create form fields from INTAKE template
      const formFieldsParams = INTAKE.map((field, index) => {
        // Extract question key from template by splitting on "--" and taking the first part
        const questionKey = field.question_key
          ? field.question_key.split("--")[0]
          : `question-${index + 1}`;

        return {
          form_id: intakeForm.id,
          position: field.position,
          type: field.type as "text" | "textarea" | "select" | "checkbox" | "radio",
          label: field.label,
          placeholder: field.placeholder,
          required: field.required,
          options: field.options,
          question_key: questionKey,
        };
      });

      await dao.formFields.createMany(formFieldsParams, trx);

      return {
        tenant,
        tenantBrand,
        intakeForm,
      };
    });

    if (result instanceof AppError) return result;

    revalidatePath("/admin", "layout");
    redirect(`/admin/${result.tenant.id}/overview`);
  });
}

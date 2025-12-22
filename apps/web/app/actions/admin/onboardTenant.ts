"use server";

import { DEFAULT_FORM_SUBMISSION_STATUSES, DEFAULT_TENANT_SETTINGS, EMPTY_UUID } from "@boost/config";
import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao } from "@boost/openfga";
import {
  DefaultForm,
  Form,
  FormFieldType,
  Tenant,
  TenantBrand,
  TenantFormSubmissionStatus,
  TenantSettings,
} from "@boost/types";
import { AppError, safeAction } from "models/error";
import type { Err, Ok } from "models/error/types";
import { defaultFormSchema } from "models/forms/default-fom.zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";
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
  tenantEmails: z.array(z.email()),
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

export type OnboardTenantInput = z.infer<typeof onboardTenantSchema>;

export interface OnboardTenantResult {
  tenant: Tenant;
  tenantBrand: TenantBrand;
  intakeForm: Form;
}

/**
 * Onboards a new tenant by creating the tenant record and initializing its default brand, intake form, and form fields.
 *
 * @param input - Onboarding values (slug, displayName, plan, state, optional crmProvider, and optional tenantEmails)
 * @returns `Ok<OnboardTenantResult>` containing the created `tenant`, `tenantBrand`, and `intakeForm` on success; `Err` (`AppError`) on failure (for example, when the tenant slug already exists)
 */
export async function onboardTenant(
  input: OnboardTenantInput
): Promise<Ok<OnboardTenantResult> | Err> {
  const maybeAdminSession = await getAdminSession();
  if (maybeAdminSession instanceof AppError) {
    redirect("/admin/login");
  }
  return safeAction<OnboardTenantResult>(
    async () => {
      const validatedInput = onboardTenantSchema.parse(input);
      const db = knex();
      const result = await db.transaction(async (trx) => {
        const dao = initDao(trx);

        // Check if slug already exists
        const existingTenant = await dao.tenant.getTenantBySlug(validatedInput.slug, trx);

        if (existingTenant) {
          return AppError.badRequest("Tenant slug already exists");
        }

        // 1. Create tenant
        const tenant = await dao.tenant.create(
          {
            slug: validatedInput.slug,
            display_name: validatedInput.displayName,
            tenant_email: validatedInput.tenantEmails || [],
            country_code: validatedInput.country_code,
            region_code: validatedInput.region_code,
            city: validatedInput.city,
            zip_code: validatedInput.zip_code,
          },
          trx
        );

        await dao.tenant.createPayment(
          {
            tenant_id: tenant.id,
            plan: validatedInput.plan,
            state: validatedInput.state,
          },
          trx
        );

        // 2. Create default tenant brand
        const tenantBrand = await dao.tenantBrand.create(
          {
            tenant_id: tenant.id,
            theme_json: {},
            logo_url: null,
          },
          trx
        );

        let intakeForm: Form | null = null;

        if (validatedInput.defaultFormId && validatedInput.defaultFormId !== EMPTY_UUID) {
          const defaultForm = await trx<DefaultForm>("default_form").where("id", validatedInput.defaultFormId).first();
          if (!defaultForm) {
            return AppError.badRequest("Default form not found");
          }

          const typedDefaultFormSchema = defaultFormSchema.parse(defaultForm.schema_json);
          
          // 3. Create intake form
          intakeForm = await dao.form.create(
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
          const formFieldsParams = typedDefaultFormSchema.map((field, index) => {
            return {
              form_id: intakeForm!.id,
              position: field.position,
              type: field.type,
              label: field.label,
              placeholder: field.placeholder,
              required: field.required,
              options: field.options,
              question_key: field.question_key,
            };
          });

          await dao.formFields.createMany(formFieldsParams, trx);

        }

        // 4. Create default form submission statuses - these are the default statuses for the kanban board
        const tenantFormSubmissionStatusRows = DEFAULT_FORM_SUBMISSION_STATUSES.map((status) => ({
          tenant_id: tenant.id,
          ...status,
        }));

        await trx<TenantFormSubmissionStatus>("tenant_form_submission_status").insert(
          tenantFormSubmissionStatusRows
        );

        // 5. Create default tenant settings - these are the default feature flags and settings
        const tenantSettingsRows = DEFAULT_TENANT_SETTINGS.map((setting) => ({
          tenant_id: tenant.id,
          key: setting.key,
          value: setting.value,
        }));

        await trx<TenantSettings>("tenant_settings").insert(tenantSettingsRows);

        return {
          tenant,
          tenantBrand,
          intakeForm,
        };
      });

      if (result instanceof AppError) return result;

      try {
        const openfga = new OpenFgaDao();
        await openfga.grant({
          object: obj("tenant", result.tenant.id),
          relation: "global",
          user: "system:root",
        });
      } catch (error) {
        console.error(error);
        // continue with onboarding, will be reconciled later
        // TODO: retry or rollback transaction
      }

      revalidatePath("/admin", "layout");
      redirect(`/admin/${result.tenant.id}/overview`);
    },
    {
      params: input,
      metricName: "action.admin.onboardTenant",
      session: maybeAdminSession,
    }
  );
}

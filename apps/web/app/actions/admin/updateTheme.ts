"use server";

import { initDao, knex } from "@boost/db";
import { AppError, safeAction } from "models/error";
import { tenantThemeSchema, TenantThemeSchema } from "models/theme.zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";

/**
 * Update a tenant's theme settings and invalidate the admin layout cache.
 *
 * @param theme - Theme values (including `id`) describing the tenant's colors, fonts, and layout tokens
 * @returns `AppError` if the tenant is not found or the action fails, otherwise an object with `tenantBrand` containing the updated tenant brand record
 */
export async function updateTheme(theme: TenantThemeSchema) {
  const maybeAdminSession = await getAdminSession();
  return safeAction(
    async () => {
      if (maybeAdminSession instanceof AppError) {
        redirect("/admin/login");
      }

      const db = knex();
      const parsedTheme = tenantThemeSchema.parse(theme);

      const newTheme = await db.transaction(async (trx) => {
        const dao = initDao(trx);
        const tenant = await dao.tenant.getTenantById(theme.id);

        if (!tenant) {
          return AppError.notFound("Tenant not found");
        }

        const updatedTenantBrand = await dao.tenantBrand.updateTenantBrand(tenant.id, {
          theme_json: {
            background: parsedTheme.backgroundColor,
            backgroundColor: parsedTheme.backgroundColor,
            accentColor: parsedTheme.accentColor,
            primaryColor: parsedTheme.primaryColor,
            primaryForegroundColor: parsedTheme.primaryForegroundColor,
            secondaryColor: parsedTheme.secondaryColor,
            secondaryForegroundColor: parsedTheme.secondaryForegroundColor,
            accentForegroundColor: parsedTheme.accentForegroundColor,
            backgroundForegroundColor: parsedTheme.backgroundForegroundColor,
            borderRadius: parsedTheme.borderRadius,
            headingFont: parsedTheme.headingFont,
            bodyFont: parsedTheme.bodyFont,
            logoUrl: parsedTheme.logoUrl,
          },
        });

        return {
          tenantBrand: updatedTenantBrand,
        };
      });

      if (newTheme instanceof AppError) {
        return newTheme;
      }

      revalidatePath("/admin", "layout");

      return newTheme;
    },
    {
      params: theme,
      metricName: "action.admin.updateTheme",
      session: maybeAdminSession instanceof AppError ? null : maybeAdminSession,
    }
  );
}

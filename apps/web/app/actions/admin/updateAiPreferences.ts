"use server";

import { initDao, knex } from "@boost/db";
import { AiPreferences, aiPreferencesSchema } from "models/ai-preferences.zod";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";

export interface UpdateAiPreferencesInput {
  tenantId: string;
  preferences: AiPreferences;
}

/**
 * Update a tenant's AI preferences and revalidate the admin agent page cache.
 *
 * Validates `input.preferences`, updates the tenant's `ai_prefs_json` inside a transaction, triggers revalidation of `/admin/{tenantId}/agent` on success, and redirects to `/admin/login` if no admin session is present.
 *
 * @param input - Object containing the target tenant ID and the new AI preferences:
 *   - `tenantId`: ID of the tenant to update
 *   - `preferences`: validated AI preferences to store
 * @returns The updated tenant record on success, or an `AppError` describing the failure (for example, not found or validation error).
 */
export async function updateAiPreferences(input: UpdateAiPreferencesInput) {
  const maybeAdminSession = await getAdminSession();
  return safeAction(
    async () => {
      if (maybeAdminSession instanceof AppError) {
        redirect("/admin/login");
      }

      const parsedPreferences = aiPreferencesSchema.parse(input.preferences);
      const db = knex();
      const result = await db.transaction(async (trx) => {
        const dao = initDao(trx);
        const tenant = await dao.tenant.getTenantById(input.tenantId);

        if (!tenant) {
          return AppError.notFound("Tenant not found");
        }

        const updatedTenant = await dao.tenant.updateTenant(input.tenantId, {
          ai_prefs_json: parsedPreferences,
        });

        return updatedTenant;
      });

      if (result instanceof AppError) {
        return result;
      }

      revalidatePath(`/admin/${input.tenantId}/agent`);
      return result;
    },
    {
      params: input as unknown as Record<string, unknown>,
      metricName: "action.admin.updateAiPreferences",
      session: maybeAdminSession instanceof AppError ? null : maybeAdminSession,
    }
  );
}

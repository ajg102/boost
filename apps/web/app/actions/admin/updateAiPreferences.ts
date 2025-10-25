"use server";

import { initDao, knex } from "@boost/db";
import { auth } from "auth";
import { AiPreferences, aiPreferencesSchema } from "models/ai-preferences.zod";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export interface UpdateAiPreferencesInput {
  tenantId: string;
  preferences: AiPreferences;
}

export async function updateAiPreferences(input: UpdateAiPreferencesInput) {
  return safeAction(async () => {
    const session = await auth();
    if (!session) {
      redirect("/admin/login");
    }

    const parsedPreferences = aiPreferencesSchema.parse(input.preferences);

    const result = await knex.transaction(async (trx) => {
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
      return AppError.notFound("Tenant not found");
    }

    revalidatePath(`/admin/${input.tenantId}/agent`);
    return result;
  });
}

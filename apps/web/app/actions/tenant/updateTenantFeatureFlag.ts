"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { featureFlagsKeys, lockedFeatureFlagsKeys } from "models/tenant/settings";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  key: z.enum(featureFlagsKeys),
  value: z.boolean(),
  revalidatePath: z.string().optional(),
});

/**
 * Generic action to update any tenant setting.
 *
 * Validates permissions based on the setting:
 * - Super admin only settings require super_admin relation on system:root
 * - Other settings require editor relation on the tenant
 *
 * Upserts the setting in tenant_settings table with onConflict merge.
 * The value is validated against the schema for the given key.
 *
 * @param input - Type-safe input object where value type matches the key
 * @returns Success result or AppError
 */
export async function updateTenantFeatureFlag(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, key, value, revalidatePath: pathToRevalidate } = schema.parse(input);

      if (!session) {
        return AppError.unauthorized("Unauthorized");
      }

      const db = knex();
      const dao = initDao(db);
      const tenant = await dao.tenant.getTenantBySlug(tenantSlug);

      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      const openfga = new OpenFgaDao();

      // Check if this setting requires super admin access
      if (lockedFeatureFlagsKeys.includes(key)) {
        const isSuperAdmin = await openfga.check({
          user: user(session.user.id),
          relation: "super_admin",
          object: "system:root",
        });

        if (!isSuperAdmin) {
          return AppError.unauthorized(
            "Unauthorized - super admin access required for this setting"
          );
        }
      } else {
        // Regular settings require editor access
        const isEditor = await openfga.check({
          user: user(session.user.id),
          relation: "editor",
          object: obj("tenant", tenant.id),
        });

        if (!isEditor) {
          return AppError.unauthorized("Unauthorized - editor access required");
        }
      }

      // Upsert the setting with dotted key path
      const dottedKey = `feature_flags.${key}`;
      await db("tenant_settings")
        .insert({
          tenant_id: tenant.id,
          key: dottedKey,
          value,
        })
        .onConflict(["tenant_id", "key"])
        .merge({
          value,
        });

      // Revalidate the specified path or default to feature flags settings page
      if (pathToRevalidate) {
        revalidatePath(pathToRevalidate);
      } else {
        revalidatePath(`/t/${tenantSlug}/dashboard/settings/feature-flags`);
      }

      return { success: true };
    },
    {
      params: input,
      metricName: "action.tenant.updateTenantFeatureFlag",
      session,
    }
  );
}

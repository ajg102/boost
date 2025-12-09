"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import type { FounderActionItemMutator, UserId } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  actionItemId: z.string(),
  updates: z.object({
    title: z.string().optional(),
    description: z.string().nullable().optional(),
    status: z.string().optional(),
    priority: z.number().optional(),
    due_at: z.date().nullable().optional(),
    completed_at: z.date().nullable().optional(),
    assigned_to_user_id: z.string().nullable().optional(),
    metadata_json: z.any().optional(),
  }),
});

export async function updateFounderActionItem(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, actionItemId, updates } = schema.parse(input);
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
      const canEdit = await openfga.check({
        user: user(session.user.id),
        relation: "editor",
        object: obj("tenant", tenant.id),
      });
      if (!canEdit) {
        return AppError.unauthorized("You do not have permission to update action items");
      }

      const actionItem = await db("founder_action_item")
        .where("id", actionItemId)
        .where("tenant_id", tenant.id)
        .first();

      if (!actionItem) {
        return AppError.notFound("Action item not found");
      }

      // Convert empty strings to null for nullable fields
      const cleanedUpdates = {
        ...updates,
        assigned_to_user_id:
          updates.assigned_to_user_id && updates.assigned_to_user_id.trim() !== ""
            ? (updates.assigned_to_user_id as UserId)
            : null,
      };

      const mutator: FounderActionItemMutator = {
        ...cleanedUpdates,
        updated_at: new Date(),
      };

      // If status is being set to completed and completed_at is not set, set it now
      if (updates.status === "completed" && !updates.completed_at && !actionItem.completed_at) {
        mutator.completed_at = new Date();
      }

      // If status is being changed from completed, clear completed_at
      if (updates.status && updates.status !== "completed" && actionItem.status === "completed") {
        mutator.completed_at = null;
      }

      await db("founder_action_item").where("id", actionItemId).update(mutator);

      // Fetch updated item to return
      const updatedItem = await db("founder_action_item").where("id", actionItemId).first();

      const profile = await db("founder_profile")
        .where("id", actionItem.founder_profile_id)
        .first();

      if (profile) {
        revalidatePath(`/t/${tenantSlug}/dashboard/users/${profile.user_id}`);
      }

      return { success: true, actionItem: updatedItem };
    },
    {
      params: input,
      metricName: "action.founders.updateActionItem",
      session,
    }
  );
}

"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import type { FounderActionItemInitializer } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  founderProfileId: z.string(),
  actionItem: z.object({
    title: z.string(),
    description: z.string().nullable().optional(),
    status: z.string().optional(),
    priority: z.number().optional(),
    due_at: z.date().nullable().optional(),
    assigned_to_user_id: z.string().nullable().optional(),
    metadata_json: z.any().optional(),
  }),
});

export async function createFounderActionItem(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, founderProfileId, actionItem } = schema.parse(input);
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
        return AppError.unauthorized("You do not have permission to create action items");
      }

      // Verify founder profile exists and belongs to tenant
      const profile = await db("founder_profile")
        .where("id", founderProfileId)
        .where("tenant_id", tenant.id)
        .first();

      if (!profile) {
        return AppError.notFound("Founder profile not found");
      }

      const initializer: FounderActionItemInitializer = {
        tenant_id: tenant.id,
        founder_profile_id: founderProfileId as any,
        created_by_user_id: session.user.id as any,
        title: actionItem.title,
        description: actionItem.description ?? null,
        status: actionItem.status ?? "pending",
        priority: actionItem.priority ?? 0,
        due_at: actionItem.due_at ?? null,
        assigned_to_user_id:
          actionItem.assigned_to_user_id && actionItem.assigned_to_user_id.trim() !== ""
            ? (actionItem.assigned_to_user_id as any)
            : null,
        metadata_json: actionItem.metadata_json ?? {},
      };

      const [newActionItem] = await db("founder_action_item").insert(initializer).returning("*");

      revalidatePath(`/t/${tenantSlug}/dashboard/users/${profile.user_id}`);

      return { actionItem: newActionItem };
    },
    {
      params: input,
      metricName: "action.founders.createActionItem",
      session,
    }
  );
}

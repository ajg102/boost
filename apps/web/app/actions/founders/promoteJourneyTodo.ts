"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import type { FounderActionItemInitializer, FounderProfileId, UserId } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  founderProfileId: z.string(),
  journeyTodoId: z.string(),
});

export async function promoteJourneyTodo(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, founderProfileId, journeyTodoId } = schema.parse(input);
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
        return AppError.unauthorized("You do not have permission to promote todos");
      }

      // Verify founder profile exists and belongs to tenant
      const profile = await db("founder_profile")
        .where("id", founderProfileId)
        .where("tenant_id", tenant.id)
        .first();

      if (!profile) {
        return AppError.notFound("Founder profile not found");
      }

      // Get the journey todo and verify it belongs to the user
      const todo = await db("journey_todo")
        .join("journey_session", "journey_todo.journey_session_id", "journey_session.id")
        .join("form_submission", "journey_session.id", "form_submission.journey_id")
        .where("journey_todo.id", journeyTodoId)
        .where("journey_todo.tenant_id", tenant.id)
        .where("form_submission.user_id", profile.user_id)
        .select("journey_todo.*")
        .first();

      if (!todo) {
        return AppError.notFound("Journey todo not found");
      }

      // Check if already promoted
      const metaJson = (todo.meta_json as any) || {};
      if (metaJson.promoted_to_founder_action_item === true) {
        return AppError.badRequest("This todo has already been promoted");
      }

      // Create action item from todo
      const initializer: FounderActionItemInitializer = {
        tenant_id: tenant.id,
        founder_profile_id: founderProfileId as FounderProfileId,
        created_by_user_id: session.user.id as UserId,
        title: todo.title,
        description: todo.description,
        status: "pending",
        priority: 0,
        due_at: todo.due_at,
        metadata_json: {
          ...metaJson,
          promoted_from_journey_todo_id: journeyTodoId,
        },
      };

      const [newActionItem] = await db("founder_action_item").insert(initializer).returning("*");

      // Update journey todo meta_json to mark it as promoted
      const updatedMetaJson = {
        ...metaJson,
        promoted_to_founder_action_item: true,
        promoted_at: new Date().toISOString(),
        promoted_to_founder_profile_id: founderProfileId,
        promoted_action_item_id: newActionItem.id,
      };

      await db("journey_todo")
        .where("id", journeyTodoId)
        .update({
          meta_json: db.raw("?::jsonb", [JSON.stringify(updatedMetaJson)]),
        });

      revalidatePath(`/t/${tenantSlug}/dashboard/users/${profile.user_id}`);

      return { actionItem: newActionItem };
    },
    {
      params: input,
      metricName: "action.founders.promoteJourneyTodo",
      session,
    }
  );
}

"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  userId: z.string(),
  journeyTodoId: z.string(),
});

export async function rejectJourneyTodo(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, userId, journeyTodoId } = schema.parse(input);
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
        return AppError.unauthorized("You do not have permission to reject todos");
      }

      // Get the journey todo and verify it belongs to the user
      const todo = await db("journey_todo")
        .join("journey_session", "journey_todo.journey_session_id", "journey_session.id")
        .join("form_submission", "journey_session.id", "form_submission.journey_id")
        .where("journey_todo.id", journeyTodoId)
        .where("journey_todo.tenant_id", tenant.id)
        .where("form_submission.user_id", userId)
        .select("journey_todo.*")
        .first();

      if (!todo) {
        return AppError.notFound("Journey todo not found");
      }

      // Check if already promoted or rejected
      const metaJson = (todo.meta_json as any) || {};
      if (metaJson.promoted_to_founder_action_item === true) {
        return AppError.badRequest("This todo has already been promoted");
      }
      if (metaJson.rejected_as_founder_action_item === true) {
        return AppError.badRequest("This todo has already been rejected");
      }

      // Update journey todo meta_json to mark it as rejected
      const updatedMetaJson = {
        ...metaJson,
        rejected_as_founder_action_item: true,
        rejected_at: new Date().toISOString(),
        rejected_by_user_id: session.user.id,
      };

      await db("journey_todo")
        .where("id", journeyTodoId)
        .update({
          meta_json: db.raw("?::jsonb", [JSON.stringify(updatedMetaJson)]),
        });

      // Get founder profile to revalidate the page
      const profile = await db("founder_profile")
        .where("user_id", userId)
        .where("tenant_id", tenant.id)
        .first();

      if (profile) {
        revalidatePath(`/t/${tenantSlug}/dashboard/users/${userId}`);
      }

      return { success: true };
    },
    {
      params: input,
      metricName: "action.founders.rejectJourneyTodo",
      session,
    }
  );
}

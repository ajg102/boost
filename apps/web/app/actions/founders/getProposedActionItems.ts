"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import type { JourneyTodo } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  userId: z.string(),
});

export async function getProposedActionItems(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, userId } = schema.parse(input);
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
      const canView = await openfga.check({
        user: user(session.user.id),
        relation: "viewer",
        object: obj("tenant", tenant.id),
      });
      if (!canView) {
        return AppError.unauthorized("Unauthorized");
      }

      // Get all journey todos from user's journey sessions
      // Join: journey_todo -> journey_session -> form_submission -> filter by user_id
      // Filter out todos that have already been promoted or rejected
      const todos = await db<JourneyTodo>("journey_todo")
        .join("journey_session", "journey_todo.journey_session_id", "journey_session.id")
        .join("form_submission", "journey_session.id", "form_submission.journey_id")
        .where("form_submission.user_id", userId)
        .where("journey_todo.tenant_id", tenant.id)
        .where("journey_session.status", "completed")
        .where((builder) => {
          // Filter out todos where meta_json->>'promoted_to_founder_action_item' is true
          builder
            .whereNull("journey_todo.meta_json")
            .orWhereRaw(
              "(journey_todo.meta_json->>'promoted_to_founder_action_item')::boolean IS NULL"
            )
            .orWhereRaw(
              "(journey_todo.meta_json->>'promoted_to_founder_action_item')::boolean = false"
            );
        })
        .where((builder) => {
          // Filter out todos where meta_json->>'rejected_as_founder_action_item' is true
          builder
            .whereNull("journey_todo.meta_json")
            .orWhereRaw(
              "(journey_todo.meta_json->>'rejected_as_founder_action_item')::boolean IS NULL"
            )
            .orWhereRaw(
              "(journey_todo.meta_json->>'rejected_as_founder_action_item')::boolean = false"
            );
        })
        .select("journey_todo.*")
        .orderBy("journey_todo.rank", "asc")
        .orderBy("journey_todo.created_at", "desc");

      return { todos };
    },
    {
      params: input,
      metricName: "action.founders.getProposedActionItems",
      session,
    }
  );
}

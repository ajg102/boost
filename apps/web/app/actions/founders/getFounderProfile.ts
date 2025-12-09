"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import type { FounderProfile, UserId, User as UserType } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  userId: z.string(),
});

export async function getFounderProfile(input: z.infer<typeof schema>) {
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

      const maybeUser = await db<UserType>("user").where("id", userId).first();
      if (!maybeUser) {
        return AppError.notFound("User not found");
      }

      let profile: FounderProfile | null = null;

      const maybeProfile = await db<FounderProfile>("founder_profile")
        .where("user_id", userId)
        .where("tenant_id", tenant.id)
        .first();

      if (maybeProfile) {
        profile = maybeProfile;
      } else {
        const submission = await db("form_submission")
          .where("user_id", userId)
          .where("tenant_id", tenant.id)
          .first();
        if (!submission) {
          return AppError.notFound("User not found");
        }
        const [newProfile] = await db<FounderProfile>("founder_profile")
          .insert({
            user_id: userId as UserId,
            tenant_id: tenant.id,
          })
          .returning("*");

        profile = newProfile;
      }

      return {
        tenant_id: tenant.id,
        user: maybeUser,
        profile,
      };
    },
    {
      params: input,
      metricName: "action.founders.getProfile",
      session,
    }
  );
}

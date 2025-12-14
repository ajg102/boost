"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import type { FounderDocument } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  founderProfileId: z.string(),
});

export async function getFounderDocuments(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, founderProfileId } = schema.parse(input);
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

      // Verify founder profile exists and belongs to tenant
      const profile = await db("founder_profile")
        .where("id", founderProfileId)
        .where("tenant_id", tenant.id)
        .first();

      if (!profile) {
        return AppError.notFound("Founder profile not found");
      }

      const documents = await db<FounderDocument>("founder_document")
        .select(
          "founder_document.*",
          "user.name as uploaded_by_user_name",
          "user.email as uploaded_by_user_email"
        )
        .leftJoin("user", "founder_document.uploaded_by_user_id", "user.id")
        .where("founder_document.founder_profile_id", founderProfileId)
        .where("founder_document.tenant_id", tenant.id)
        .orderBy("founder_document.created_at", "desc");

      return { documents };
    },
    {
      params: input,
      metricName: "action.founders.getDocuments",
      session,
    }
  );
}

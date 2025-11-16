"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { z } from "zod";

const schema = z.object({
  tenantId: z.string(),
});

interface TenantFormSubmissionStatus {
  status: string;
  label: string;
  base_color: string;
}

/**
 * Fetches active tenant statuses for use in status selectors.
 *
 * @param input - Object containing `tenantId`
 * @returns Array of tenant form submission statuses
 */
export async function getTenantStatuses(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantId } = schema.parse(input);

      if (!session) {
        return AppError.unauthorized("Unauthorized");
      }

      const db = knex();
      const dao = initDao(db);

      const tenant = await dao.tenant.getTenantById(tenantId);
      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      const openfga = new OpenFgaDao();
      const allowed = await openfga.check({
        user: user(session.user.id),
        relation: "viewer",
        object: obj("tenant", tenant.id),
      });
      if (!allowed) {
        return AppError.unauthorized("Unauthorized");
      }

      // Fetch only active tenant statuses ordered by sort_order
      const statuses = await db<TenantFormSubmissionStatus>("tenant_form_submission_status")
        .where("tenant_id", tenantId)
        .where("is_active", true)
        .whereNull("archived_at")
        .orderBy("sort_order", "asc")
        .select("status", "label", "base_color");

      return statuses;
    },
    {
      params: input,
      metricName: "action.submissions.getTenantStatuses",
      session,
    }
  );
}

"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
});

interface TenantFormSubmissionStatus {
  id: string;
  tenant_id: string;
  status: string;
  label: string;
  description: string | null;
  sort_order: number;
  base_color: string;
  is_active: boolean;
  is_terminal: boolean;
  created_at: Date;
  updated_at: Date;
  archived_at: Date | null;
}

/**
 * Fetches board statuses for a tenant.
 *
 * @param input - Object containing `tenantSlug`
 * @returns Array of tenant form submission statuses
 */
export async function getBoardStatuses(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug } = schema.parse(input);

      if (!session) {
        return AppError.unauthorized("Unauthorized");
      }

      const db = knex();
      const dao = initDao(db);

      const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      // Check viewer or member permissions
      const openfga = new OpenFgaDao();
      const canView = await openfga.check({
        user: user(session.user.id),
        relation: "viewer",
        object: obj("tenant", tenant.id),
      });
      if (!canView) {
        return AppError.forbidden("Unauthorized");
      }

      // Fetch only active tenant statuses ordered by sort_order
      const statuses = await db<TenantFormSubmissionStatus>("tenant_form_submission_status")
        .where("tenant_id", tenant.id)
        .where("is_active", true)
        .whereNull("archived_at")
        .orderBy("sort_order", "asc")
        .select("*");

      return statuses;
    },
    {
      params: input,
      metricName: "action.board.getStatuses",
      session,
    }
  );
}

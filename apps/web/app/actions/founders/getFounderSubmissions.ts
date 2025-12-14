"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import type { FormSubmission } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  userId: z.string(),
});

export async function getFounderSubmissions(input: z.infer<typeof schema>) {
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

      // Fetch tenant statuses to get labels and colors
      const tenantStatuses = await db("tenant_form_submission_status")
        .where("tenant_id", tenant.id)
        .where("is_active", true)
        .whereNull("archived_at")
        .select("status", "label", "base_color");

      // Create a map of status -> { label, base_color }
      const statusMap = new Map(
        tenantStatuses.map((s) => [s.status, { label: s.label, base_color: s.base_color }])
      );

      // Get form submissions for the user with status information
      const submissions = await db<FormSubmission>("form_submission")
        .select<(FormSubmission & { form_title: string; form_slug: string; status: string })[]>(
          "form_submission.*",
          "form.title as form_title",
          "form.slug as form_slug",
          "form_submission_status_current.status"
        )
        .leftJoin("form", "form_submission.form_id", "form.id")
        .leftJoin(
          "form_submission_status_current",
          "form_submission.id",
          "form_submission_status_current.form_submission_id"
        )
        .where("form_submission.user_id", userId)
        .where("form_submission.tenant_id", tenant.id)
        .orderBy("form_submission.created_at", "desc");

      // Enrich submissions with status label and base_color
      const enrichedSubmissions = submissions.map((submission) => {
        const status = (submission as any).status;
        const statusInfo = status ? statusMap.get(status) : null;
        return {
          ...submission,
          status: status || null,
          status_label: statusInfo?.label || status || null,
          status_base_color: statusInfo?.base_color || "gray",
        };
      });

      return { submissions: enrichedSubmissions };
    },
    {
      params: input,
      metricName: "action.founders.getSubmissions",
      session,
    }
  );
}

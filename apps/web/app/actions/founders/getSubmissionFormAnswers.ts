"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import type { FormAnswer } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import formatAnswer from "services/forms/format-answer";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  submissionId: z.string(),
});

export async function getSubmissionFormAnswers(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, submissionId } = schema.parse(input);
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

      // Get form submission and verify it belongs to tenant
      const formSubmission = await db("form_submission")
        .where("id", submissionId)
        .where("tenant_id", tenant.id)
        .first();

      if (!formSubmission) {
        return AppError.notFound("Form submission not found");
      }

      // Get journey session ID from form submission metadata
      const metadata = formSubmission.metadata as any;
      const journeySessionId = metadata?.journey_session_id;

      if (!journeySessionId) {
        return { answers: {} };
      }

      // Get form answers
      const formAnswers = await db<FormAnswer>("form_answer")
        .where("journey_session_id", journeySessionId)
        .where("tenant_id", tenant.id)
        .select("*")
        .orderBy("created_at", "asc");

      // Format answers
      const answers: Record<string, unknown> = {};
      formAnswers.forEach((answer) => formatAnswer(answer, answers));

      return { answers, formAnswers };
    },
    {
      params: input,
      metricName: "action.founders.getSubmissionFormAnswers",
      session,
    }
  );
}

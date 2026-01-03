import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeApiRoute } from "models/error";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const session = await auth();
  return safeApiRoute(
    request,
    async () => {
      if (!session) {
        return AppError.unauthorized();
      }

      const { searchParams } = new URL(request.url);
      const tenantSlug = searchParams.get("tenantSlug");
      const formId = searchParams.get("formId");

      if (!tenantSlug || !formId) {
        return AppError.badRequest("tenantSlug and formId are required");
      }

      const db = knex();
      const dao = initDao(db);

      const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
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
        return AppError.forbidden();
      }

      const form = await dao.form.getById(formId);
      if (!form) {
        return AppError.notFound("Published form not found");
      }

      if (form.tenant_id !== tenant.id) {
        // use not found to not leak a valid form id
        return AppError.notFound("Published form not found");
      }

      const questions = await dao.formFields.getByFormId(form.id);

      // Return form info and questions
      return {
        formTitle: form.title,
        formId: form.id,
        questions: questions.map((q) => ({
          question_key: q.question_key,
          label: q.label,
        })),
      };
    },
    {
      session,
      metricName: "api.integrations.form-questions",
    }
  );
}

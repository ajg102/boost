"use server";
import { initDao, knex } from "@boost/db";
import { TenantId } from "@boost/types";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";
import { FormWithQuestions } from "./listForms";

/**
 * Create a new draft form for a tenant with the given slug, title, and optional description.
 *
 * If the caller is not authenticated as an admin, the request will be redirected to /admin/login.
 *
 * @param input - Creation parameters
 * @param input.tenantId - ID of the tenant that will own the form
 * @param input.slug - Unique slug for the form within the tenant
 * @param input.title - Human-readable title for the form
 * @param input.description - Optional description or `null`
 * @param input.completion_message_markdown - Optional completion message in Markdown format or `null`
 * @returns The created FormWithQuestions containing the persisted form record and its questions
 * @throws AppError.notFound if the specified tenant cannot be found
 */
export async function createForm(input: {
  tenantId: string;
  slug: string;
  title: string;
  description?: string | null;
  completion_message_markdown?: string;
}) {
  const maybeAdminSession = await getAdminSession();
  if (maybeAdminSession instanceof AppError) {
    redirect("/admin/login");
  }
  return safeAction(
    async () => {
      const db = knex();
      const dao = initDao(db);
      const tenant = await dao.tenant.getTenantById(input.tenantId);
      if (!tenant) throw AppError.notFound("Tenant not found");
      const result = await db.transaction(async (trx) => {
        const dao = initDao(trx);
        const [created] = await dao.form.create({
          tenant_id: input.tenantId as TenantId,
          slug: input.slug,
          title: input.title,
          description: input.description ?? null,
          version: 1,
          state: "draft",
          schema_json: {},
          completion_message_markdown: input.completion_message_markdown ?? null,
        });

        // Fetch questions (will be empty for new forms)
        const questions = await dao.formFields.getByFormId(created.id);

        return {
          ...created,
          questions,
        } as FormWithQuestions;
      });
      revalidatePath(`/admin`, "layout");
      revalidatePath(`/admin/${tenant.id}/forms`, "layout");
      return result;
    },
    {
      params: input,
      metricName: "action.admin.createForm",
      session: maybeAdminSession,
    }
  );
}

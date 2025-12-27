"use server";

import { initDao, knex } from "@boost/db";
import { AppError, safeAction } from "models/error";
import { publishFormSchema } from "models/forms/admin-forms.zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";

export interface PublishFormInput {
  tenantId: string;
  formId: string;
}

/**
 * Publish a form for a tenant and make it the sole published form with the same slug.
 *
 * Validates input, verifies an admin session (redirecting to /admin/login if absent), updates database state within a transaction to set any other published form with the same slug to "draft", then sets the target form to "published", and triggers revalidation of the admin forms page.
 *
 * @param input - Object containing `tenantId` (tenant identifier) and `formId` (identifier of the form to publish)
 * @returns An object with `ok: true` on success
 * @throws {AppError} If the target form cannot be found
 */
export async function publishForm(input: PublishFormInput) {
  const maybeAdminSession = await getAdminSession();
  if (maybeAdminSession instanceof AppError) {
    redirect("/admin/login");
  }
  return safeAction(
    async () => {
      // Validate input against the zod schema
      const validatedInput = publishFormSchema.parse(input);

      const db = knex();
      await db.transaction(async (trx) => {
        const dao = initDao(trx);
        const forms = await dao.form.getByTenantId(validatedInput.tenantId);
        const toPublish = forms.find((f) => f.id === validatedInput.formId);
        if (!toPublish) throw AppError.notFound("Form not found");

        // Unpublish any other published form with same slug
        const sameSlug = forms.filter((f) => f.slug === toPublish.slug && f.id !== toPublish.id);
        const publishedSameSlug = sameSlug.filter((f) => f.state === "published");
        if (publishedSameSlug.length > 0) {
          await dao.form.updateStateForIds(
            publishedSameSlug.map((f) => f.id),
            validatedInput.tenantId,
            "draft",
            trx
          );
        }

        // Publish target form
        await dao.form.updateState(toPublish.id, validatedInput.tenantId, "published", trx);
      });

      revalidatePath("/admin/forms", "page");
      return { ok: true };
    },
    {
      params: input as unknown as Record<string, unknown>,
      metricName: "action.admin.publishForm",
      session: maybeAdminSession,
    }
  );
}

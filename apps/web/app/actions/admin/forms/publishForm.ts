"use server";

import { initDao, knex } from "@boost/db";
import { Form } from "@boost/types";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";

export interface PublishFormInput {
  tenantId: string;
  formId: string;
}

export async function publishForm(input: PublishFormInput) {
  return safeAction(async () => {
    const maybeAdminSession = await getAdminSession();
    if (maybeAdminSession instanceof AppError) {
      redirect("/admin/login");
    }

    await knex.transaction(async (trx) => {
      const dao = initDao(trx);
      const forms = await dao.form.getByTenantId(input.tenantId);
      const toPublish = forms.find((f) => f.id === input.formId);
      if (!toPublish) throw AppError.notFound("Form not found");

      // Unpublish any other published form with same slug
      const sameSlug = forms.filter((f) => f.slug === toPublish.slug && f.id !== toPublish.id);
      if (sameSlug.length > 0) {
        await trx<Form>("form")
          .whereIn(
            "id",
            sameSlug.filter((f) => f.state === "published").map((f) => f.id)
          )
          .update({ state: "draft" });
      }

      // Publish target form
      await trx<Form>("form").where({ id: toPublish.id }).update({ state: "published" });
    });

    revalidatePath("/admin/forms", "page");
    return { ok: true };
  });
}

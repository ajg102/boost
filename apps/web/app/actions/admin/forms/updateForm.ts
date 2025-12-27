"use server";

import { initDao, knex } from "@boost/db";
import { FormField, FormFieldId, FormFieldInitializer, FormId, FormState } from "@boost/types";
import { AppError, safeAction } from "models/error";

import { formBuilderSchemaWithKeyChecks } from "models/forms/admin-forms.zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";
import { z } from "zod";

const isBreakingChange = (
  formState: FormState,
  existingFormFields: FormField[],
  newFormFields: FormField[]
) => {
  // if the form is not published, we can just update the existing form
  if (formState !== "published") {
    return false;
  }
  // if the form is published, we need to check if the new form fields are breaking changes
  // a breaking change is if:
  // - a new field is added
  // - a field is removed
  // - a field is changed to a different type
  // - a field is changed to a different required state
  // - a fields options are changed
  const existingFieldsByKey = new Map<string, FormField>();
  const existingFieldsByKeySet = new Set<string>();
  for (const field of existingFormFields) {
    existingFieldsByKey.set(field.question_key, field);
    existingFieldsByKeySet.add(field.question_key);
  }

  const newFieldsByKey = new Map<string, FormField>();
  const newFieldsByKeySet = new Set<string>();
  for (const field of newFormFields) {
    newFieldsByKey.set(field.question_key, field);
    newFieldsByKeySet.add(field.question_key);
  }

  // check if any fields are new
  for (const key of newFieldsByKeySet) {
    if (!existingFieldsByKeySet.has(key)) {
      return true;
    }
  }
  // check if any fields are removed or changed
  for (const key of existingFieldsByKeySet) {
    if (!newFieldsByKeySet.has(key)) {
      return true;
    }
    const existingField = existingFieldsByKey.get(key);
    const newField = newFieldsByKey.get(key);
    if (existingField?.type !== newField?.type) {
      return true;
    }
    if (existingField?.required !== newField?.required) {
      return true;
    }
    const existingOptions = [...(existingField?.options ?? [])].sort();
    const newOptions = [...(newField?.options ?? [])].sort();
    if (JSON.stringify(existingOptions) !== JSON.stringify(newOptions)) {
      return true;
    }
  }

  return false;
};

const updateFormSchema = z.object({
  tenantId: z.uuid(),
  formId: z.uuid(),
  formData: formBuilderSchemaWithKeyChecks,
});

const updateForm = async (input: z.infer<typeof updateFormSchema>) => {
  const session = await getAdminSession();
  if (session instanceof AppError) {
    redirect("/admin/login");
  }
  return safeAction(
    async () => {
      const { tenantId, formId, formData } = updateFormSchema.parse(input);
      const db = knex();

      const result = await db.transaction(async (trx) => {
        const dao = initDao(trx);
        // Allow position reorders (swaps) within the upsert to avoid transient
        // unique(form_id, position) conflicts. Requires the constraint to be DEFERRABLE.
        await trx.raw(`SET CONSTRAINTS form_field_form_position_unique DEFERRED`);

        // validate the form exists and belongs to the tenant
        const form = await dao.form.getById(formId);
        if (!form) {
          throw AppError.notFound("Form not found", { safeMessage: "Form not found" });
        }
        const tenant = await dao.tenant.getTenantById(tenantId);
        if (!tenant) {
          throw AppError.notFound("Tenant not found", { safeMessage: "Tenant not found" });
        }
        if (tenant.id !== form.tenant_id) {
          throw AppError.forbidden("Tenant does not own form", {
            safeMessage: "Tenant does not own form",
          });
        }

        // check if we should create a new draft or update the existing one
        const existingFormFields = await dao.formFields.getByFormId(formId as FormId);

        const isBreaking = isBreakingChange(
          form.state,
          existingFormFields,
          formData.questions as FormField[]
        );

        let baseFormId: FormId = form.id;
        if (isBreaking) {
          let nextVersion = await trx
            .select<{ value: number }>(trx.raw("MAX(version) + 1 as value"))
            .from("form")
            .where("tenant_id", tenant.id)
            .where("slug", form.slug)
            .first();
          if (!nextVersion?.value) {
            nextVersion = { value: form.version + 1 };
          }

          const [createdForm] = await dao.form.create({
            tenant_id: tenant.id,
            slug: form.slug,
            title: formData.title,
            description: formData.description,
            version: nextVersion.value,
            state: "draft",
            completion_message_markdown: formData.completion_message_markdown ?? null,
          });
          // insert new form fields on a created version
          const newQuestions: FormFieldInitializer[] = formData.questions.map((q) => ({
            form_id: createdForm.id,
            position: q.position,
            type: q.type,
            label: q.label,
            required: q.required ?? false,
            question_key: q.question_key,
            placeholder: q.placeholder ?? null,
            options: q.options ?? null,
            enable_other: q.enable_other ?? false,
            step: q.step ?? null,
            min: q.min ?? null,
            max: q.max ?? null,
            accept: q.accept ?? null,
            locale: q.locale ?? "en-US",
          }));

          await dao.formFields.upsertMany(newQuestions);
          baseFormId = createdForm.id;
        } else {
          await dao.form.update(formId, tenant.id, {
            title: formData.title,
            description: formData.description,
            completion_message_markdown: formData.completion_message_markdown ?? null,
          });

          // Reconcile fields: delete removed, upsert current
          const incomingIds = new Set<string>(formData.questions.map((q) => q.id));
          const deleteIds = existingFormFields
            .filter((f) => !incomingIds.has(f.id))
            .map((f) => f.id as FormFieldId);

          const upserts: FormFieldInitializer[] = formData.questions.map((q) => ({
            id: q.id as FormFieldId,
            form_id: form.id,
            position: q.position,
            type: q.type,
            label: q.label,
            required: q.required ?? false,
            question_key: q.question_key,
            placeholder: q.placeholder ?? null,
            options: q.options ?? null,
            enable_other: q.enable_other ?? false,
            step: q.step ?? null,
            min: q.min ?? null,
            max: q.max ?? null,
            accept: q.accept ?? null,
            locale: q.locale ?? "en-US",
          }));

          await dao.formFields.deleteByIds(deleteIds);
          await dao.formFields.upsertMany(upserts);
        }

        return { formId: baseFormId, tenantId: tenant.id };
      });

      revalidatePath("/admin/forms");

      return result;
    },
    {
      params: input,
      metricName: "action.admin.updateForm",
      session: session,
    }
  );
};

export default updateForm;

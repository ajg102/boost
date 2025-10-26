"use server";

import { initDao, knex } from "@boost/db";
import { logger } from "@boost/logger";
import { Form, FormField, TenantId } from "@boost/types";
import type { Knex } from "knex";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";
import { v4 } from "uuid";

/**
 * Generate a unique question key from a label and position
 */
function generateQuestionKey(label: string, position: number): string {
  const cleanLabel = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  return `${cleanLabel}-${position}-${randomSuffix}`;
}

/**
 * Smart update of form fields that preserves existing IDs and question_keys
 * for analytics continuity while handling adds, updates, deletes, and reordering
 */
async function updateFormFields(
  trx: Knex.Transaction,
  formId: string,
  newQuestions: SaveFormInput["questions"]
) {
  // Note: We don't need to validate positions here since we always use sequential positions (0, 1, 2, 3...)
  // The frontend ensures questions are in the correct order, and we normalize positions to be sequential

  // Get existing fields using DAO
  const dao = initDao(trx);
  const existingFields = await dao.formFields.getByFormId(formId, trx);

  // Create maps for efficient lookup
  const existingById = new Map(existingFields.map((f: FormField) => [f.id, f]));
  const existingByQuestionKey = new Map(existingFields.map((f: FormField) => [f.question_key, f]));

  // Track which existing fields are still referenced
  const usedExistingIds = new Set<string>();
  const usedQuestionKeys = new Set<string>();

  // Process each new question
  for (let i = 0; i < newQuestions.length; i++) {
    const newQ = newQuestions[i];
    const position = i; // Always use sequential positions (0, 1, 2, 3...) to avoid gaps

    let fieldToUpdate: FormField | null = null;
    let questionKey = newQ.question_key;

    // Strategy 1: If new question has an ID, try to update existing field
    if (newQ.id && existingById.has(newQ.id)) {
      fieldToUpdate = existingById.get(newQ.id) || null;
      if (fieldToUpdate) {
        usedExistingIds.add(newQ.id);
        questionKey = fieldToUpdate.question_key; // Preserve existing question_key
      }
    }
    // Strategy 2: If new question has a question_key, try to match by that
    else if (newQ.question_key && existingByQuestionKey.has(newQ.question_key)) {
      fieldToUpdate = existingByQuestionKey.get(newQ.question_key) || null;
      if (fieldToUpdate) {
        usedExistingIds.add(fieldToUpdate.id);
        questionKey = newQ.question_key;
      }
    }
    // Strategy 3: Generate new question_key for new field
    else {
      questionKey = newQ.question_key ?? generateQuestionKey(newQ.label, position);
    }

    if (questionKey) {
      usedQuestionKeys.add(questionKey);
    }

    if (fieldToUpdate) {
      // Update existing field
      await dao.formFields.update(
        fieldToUpdate.id,
        {
          position,
          type: newQ.type,
          label: newQ.label,
          placeholder: newQ.placeholder ?? null,
          required: newQ.required,
          options: newQ.options ?? null,
          // Keep existing question_key for analytics continuity
        },
        trx
      );
    } else {
      // Insert new field
      await dao.formFields.create(
        {
          form_id: formId,
          position,
          type: newQ.type, // Map multiselect to checkbox
          label: newQ.label,
          placeholder: newQ.placeholder ?? null,
          required: newQ.required,
          options: newQ.options ?? null,
          question_key: questionKey ?? generateQuestionKey(newQ.label, position),
        },
        trx
      );
    }
  }

  // Delete fields that are no longer referenced
  const fieldsToDelete = existingFields.filter((f: FormField) => !usedExistingIds.has(f.id));
  if (fieldsToDelete.length > 0) {
    await dao.formFields.deleteByIds(
      fieldsToDelete.map((f: FormField) => f.id),
      trx
    );
  }
}

export interface SaveFormInput {
  tenantId: string;
  // If present, apply non-breaking edits to this version in-place
  formId?: string;
  // For creating a new slug folder
  slug?: string;
  title: string;
  description?: string | null;
  // Full set of questions to persist. question_key may be null for new fields
  questions: Array<
    Pick<FormField, "id" | "type" | "label" | "placeholder" | "required" | "options"> & {
      question_key?: string | null;
      position?: number; // Frontend can provide position, otherwise will use array index
    }
  >;
  // When true, force creating a new draft version (breaking change)
  breakingChange?: boolean;
}

/**
 * Create a new draft form for a tenant using the provided slug, title, and optional description.
 *
 * @param input - Creation parameters
 * @param input.tenantId - ID of the tenant that will own the form
 * @param input.slug - Unique slug for the form within the tenant
 * @param input.title - Human-readable title for the form
 * @param input.description - Optional description or null
 * @returns The newly created form record as stored in the database
 * @throws AppError.unauthorized if the admin authentication token is missing or invalid
 * @throws AppError.notFound if the specified tenant cannot be found
 */
export async function createForm(input: {
  tenantId: string;
  slug: string;
  title: string;
  description?: string | null;
}) {
  return safeAction(async () => {
    const maybeAdminSession = await getAdminSession();
    if (maybeAdminSession instanceof AppError) {
      redirect("/admin/login");
    }

    const dao = initDao(knex);
    const tenant = await dao.tenant.getTenantById(input.tenantId);
    if (!tenant) throw AppError.notFound("Tenant not found");
    const result = await knex.transaction(async (trx) => {
      const [created] = await trx<Form>("form")
        .insert({
          tenant_id: input.tenantId as TenantId,
          slug: input.slug,
          title: input.title,
          description: input.description ?? null,
          version: 1,
          state: "draft",
          schema_json: {},
        })
        .returning("*");
      return created;
    });
    revalidatePath(`/admin`, "layout");
    revalidatePath(`/admin/${tenant.id}/forms`, "layout");
    return result;
  });
}

/**
 * Create a new draft version of a form for the given tenant and slug.
 *
 * If `fromPreviousId` is provided, copies the schema and fields from that form into the new draft (fields receive new IDs and keep or regenerate `question_key` values). The new form's version is set to one greater than the existing forms for the same tenant and slug, and the admin UI path for the form is revalidated after creation.
 *
 * @param input.tenantId - ID of the tenant that will own the new form
 * @param input.slug - Form slug to create the new version for
 * @param input.fromPreviousId - Optional form ID to copy schema and fields from
 * @returns The created form record
 * @throws AppError.unauthorized - If the request is not authenticated as an admin
 * @throws AppError.notFound - If the tenant, target form(s), or specified previous form cannot be found
 */
export async function createVersion(input: {
  tenantId: string;
  slug: string;
  fromPreviousId?: string;
}) {
  return safeAction(async () => {
    const maybeAdminSession = await getAdminSession();
    if (maybeAdminSession instanceof AppError) {
      redirect("/admin/login");
    }

    const result = await knex.transaction(async (trx) => {
      const dao = initDao(trx);
      const tenant = await dao.tenant.getTenantById(input.tenantId, trx);
      if (!tenant) throw AppError.notFound("Tenant not found");
      const allForms = await dao.form.getByTenantIdAndSlug(tenant.id, input.slug, trx);
      if (allForms.length === 0) throw AppError.notFound("Form not found");
      let previousForm = allForms.find((f) => f.state === "published");

      if (input.fromPreviousId) {
        previousForm = await dao.form.getById(input.fromPreviousId, trx);
      }

      if (!previousForm) throw AppError.notFound("Previous form not found");

      const [created] = await trx<Form>("form")
        .insert({
          tenant_id: tenant.id as TenantId,
          slug: input.slug,
          title: previousForm?.title,
          description: previousForm?.description ?? null,
          version: allForms.length + 1,
          state: "draft",
          schema_json: input?.fromPreviousId ? previousForm?.schema_json : {},
        })
        .returning("*");

      if (input?.fromPreviousId) {
        const fields = await dao.formFields.getByFormId(input.fromPreviousId, trx);

        const formattedFields = fields.map((f, i) => ({
          ...f,
          id: v4(),
          question_key: f.question_key ?? generateQuestionKey(f.label, i),
          form_id: created.id,
        }));
        await trx<FormField>("form_field").insert(formattedFields);
      }
      return created;
    });

    revalidatePath(`/admin/${input.tenantId}/forms/${input.slug}`, "layout");
    return result;
  });
}

/**
 * Saves a form definition: creates a new draft, updates an existing form in-place, or clones an existing form to a new draft when a breaking change is requested, and synchronizes the form's fields.
 *
 * When `formId` is not provided a new draft form is created (requires `slug`). When `breakingChange` is true the existing form is cloned into a new draft version and fields are copied; otherwise the form is updated in-place and its fields are reconciled (preserving existing field IDs and question keys when possible). Triggers revalidation of the admin forms page after persistence.
 *
 * @param input - SaveFormInput containing at minimum `tenantId`, `title`, and `questions`; may include `formId` to update an existing form, `slug` for new forms, and `breakingChange` to request cloning to a new draft.
 * @returns The created or updated `Form` record.
 * @throws AppError.unauthorized if the request is not authenticated.
 * @throws AppError.notFound if a specified `formId` does not exist.
 * @throws AppError.forbidden if the specified form does not belong to the provided tenant.
 * @throws AppError.badRequest if required input is missing (for example, `slug` when creating a new form).
 */
export async function saveForm(input: SaveFormInput) {
  return safeAction(async () => {
    const maybeAdminSession = await getAdminSession();
    if (maybeAdminSession instanceof AppError) {
      redirect("/admin/login");
    }
    logger.info({ input }, "saveForm");

    const result = await knex.transaction(async (trx) => {
      const dao = initDao(trx);

      let baseForm: Form | undefined;

      if (input.formId) {
        baseForm = await dao.form.getById(input.formId, trx);
        if (!baseForm) throw AppError.notFound("Form not found");

        // Verify tenant ownership to prevent cross-tenant edits
        if (baseForm.tenant_id !== input.tenantId) {
          throw AppError.forbidden("Access denied: Form does not belong to the specified tenant");
        }
      }

      // Determine target form to update or clone
      let targetForm: Form;
      if (!baseForm) {
        if (!input.slug) throw AppError.badRequest("slug is required for new forms");
        // New slug folder: create version 1 draft
        const [created] = await trx<Form>("form")
          .insert({
            tenant_id: input.tenantId as TenantId,
            slug: input.slug,
            title: input.title,
            description: input.description ?? null,
            version: 1,
            state: "draft",
            schema_json: {},
          })
          .returning("*");
        targetForm = created;
      } else if (input.breakingChange) {
        // Clone to new draft version +1
        const [created] = await trx<Form>("form")
          .insert({
            tenant_id: baseForm.tenant_id as TenantId,
            slug: baseForm.slug,
            title: input.title ?? baseForm.title,
            description: input.description ?? baseForm.description,
            version: (baseForm.version || 0) + 1,
            state: "draft",
            schema_json: baseForm.schema_json,
          })
          .returning("*");
        targetForm = created;
      } else {
        // Non-breaking: update in-place
        const [updated] = await trx<Form>("form")
          .where({ id: baseForm.id })
          .update({ title: input.title, description: input.description ?? null })
          .returning("*");
        targetForm = updated;

        // Smart update of form fields - preserve existing IDs and question_keys
        await updateFormFields(trx, targetForm.id, input.questions);
      }

      // Insert questions for new forms and breaking changes
      if (!input.formId || input.breakingChange) {
        // Note: We always use sequential positions (0, 1, 2, 3...) for new forms
        // The frontend ensures questions are in the correct order

        for (let i = 0; i < input.questions.length; i++) {
          const q = input.questions[i];
          const position = i; // Always use sequential positions to avoid gaps

          await dao.formFields.create(
            {
              form_id: targetForm.id,
              position, // Use sequential position
              type: q.type,
              label: q.label,
              placeholder: (q as any).placeholder ?? null,
              required: q.required,
              options: (q as any).options ?? null,
              question_key: (q as any).question_key ?? generateQuestionKey(q.label, position),
            },
            trx
          );
        }
      }

      return targetForm;
    });

    revalidatePath("/admin/forms", "page");
    return result;
  });
}

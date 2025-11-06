"use server";

import { initDao, knex } from "@boost/db";
import { Form, FormField, FormFieldId, FormId, TenantId } from "@boost/types";
import type { Knex } from "knex";
import { AppError, safeAction } from "models/error";
import { saveFormSchema } from "models/forms/admin-forms.zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";
import { v4 } from "uuid";

export interface FormWithQuestions extends Form {
  questions: FormField[];
}

/**
 * Creates a predictable, human-readable question key from a label and position.
 *
 * @param label - The question label used as the base of the key
 * @param position - Zero-based position used to make the key stable across reorderings
 * @returns A kebab-cased string in the form `cleaned-label-position-randomSuffix`, for example `what-is-name-0-abc123`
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
 * Determine a unique question key from a preferred candidate and reserve it.
 *
 * Attempts the given `candidateKey`, then deterministic numeric suffixes (base-1, base-2, ...)
 * up to 999 attempts, and finally uses `fallbackGenerator` repeatedly until a unique key is found.
 *
 * @param candidateKey - Preferred question key to attempt
 * @param usedQuestionKeys - Set of keys already reserved within the current transaction; this set is mutated to include the returned key
 * @param fallbackGenerator - Function that produces alternative candidate keys when deterministic suffixing fails
 * @returns The final, reserved unique question key
 */
function validateAndReserveQuestionKey(
  candidateKey: string,
  usedQuestionKeys: Set<string>,
  fallbackGenerator: () => string
): string {
  let finalKey = candidateKey;

  // If the candidate key is already used, try deterministic suffixes
  if (usedQuestionKeys.has(finalKey)) {
    let suffix = 1;
    const baseKey = candidateKey;

    // Try numeric suffixes until we find a unique key
    do {
      finalKey = `${baseKey}-${suffix}`;
      suffix++;
    } while (usedQuestionKeys.has(finalKey) && suffix < 1000); // Prevent infinite loop

    // If we still have conflicts after 1000 attempts, fall back to random generation
    if (usedQuestionKeys.has(finalKey)) {
      finalKey = fallbackGenerator();
      // Ensure the fallback is also unique
      while (usedQuestionKeys.has(finalKey)) {
        finalKey = fallbackGenerator();
      }
    }
  }

  // Reserve the key to prevent future conflicts
  usedQuestionKeys.add(finalKey);

  return finalKey;
}

/**
 * Reconciles a form's fields to match the provided question list while preserving existing field IDs and question_keys.
 *
 * Performs the necessary inserts, updates, and deletes within the provided transaction to make the persisted fields match
 * the ordered `newQuestions`. Existing field IDs and their `question_key` values are preserved when referenced to maintain
 * analytics continuity. Positions are normalized to sequential indices starting at 0.
 *
 * @param trx - Knex transaction used for all persistence operations.
 * @param formId - The form identifier whose fields will be reconciled.
 * @param newQuestions - Ordered array of question inputs; each entry may reference an existing field by `id` or `question_key`, or represent a new field.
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
  const existingFields = await dao.formFields.getByFormId(formId as FormId, trx);

  // Create maps for efficient lookup
  const existingById = new Map(existingFields.map((f: FormField) => [f.id, f]));
  const existingByQuestionKey = new Map(existingFields.map((f: FormField) => [f.question_key, f]));

  // Track which existing fields are still referenced
  const usedExistingIds = new Set<string>();
  // Seed usedQuestionKeys with existing fields' question_key values to prevent conflicts
  const usedQuestionKeys = new Set<string>(existingFields.map((f: FormField) => f.question_key));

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
      const candidateKey = newQ.question_key ?? generateQuestionKey(newQ.label, position);
      questionKey = validateAndReserveQuestionKey(candidateKey, usedQuestionKeys, () =>
        generateQuestionKey(newQ.label, position)
      );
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
          required: newQ.required ?? false,
          options: newQ.options ?? null,
          // Keep existing question_key for analytics continuity
        },
        trx
      );
    } else {
      // Insert new field
      const finalQuestionKey =
        questionKey ??
        validateAndReserveQuestionKey(
          generateQuestionKey(newQ.label, position),
          usedQuestionKeys,
          () => generateQuestionKey(newQ.label, position)
        );

      await dao.formFields.create(
        {
          form_id: formId as FormId,
          position,
          type: newQ.type, // Map multiselect to checkbox
          label: newQ.label,
          placeholder: newQ.placeholder ?? null,
          required: newQ.required ?? false,
          options: newQ.options ?? null,
          question_key: finalQuestionKey,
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
 * Create a new draft form for a tenant with the given slug, title, and optional description.
 *
 * If the caller is not authenticated as an admin, the request will be redirected to /admin/login.
 *
 * @param input - Creation parameters
 * @param input.tenantId - ID of the tenant that will own the form
 * @param input.slug - Unique slug for the form within the tenant
 * @param input.title - Human-readable title for the form
 * @param input.description - Optional description or `null`
 * @returns The created FormWithQuestions containing the persisted form record and its questions
 * @throws AppError.notFound if the specified tenant cannot be found
 */
export async function createForm(input: {
  tenantId: string;
  slug: string;
  title: string;
  description?: string | null;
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

/**
 * Create a new draft version of a form for a tenant and slug, optionally copying schema and fields from an existing form.
 *
 * When `fromPreviousId` is provided, the new draft copies the schema and fields from that form (fields receive new IDs and unique `question_key` values). The new form's version is one greater than the existing forms for the same tenant and slug. The admin UI path for the form is revalidated after creation.
 *
 * @param input.tenantId - ID of the tenant that will own the new form
 * @param input.slug - Form slug to create the new version for
 * @param input.fromPreviousId - Optional form ID to copy schema and fields from
 * @returns The created form record with its questions
 * @throws AppError.unauthorized - If the request is not authenticated as an admin
 * @throws AppError.notFound - If the tenant, target form(s), or specified previous form cannot be found
 */
export async function createVersion(input: {
  tenantId: string;
  slug: string;
  fromPreviousId?: string;
}) {
  const maybeAdminSession = await getAdminSession();
  if (maybeAdminSession instanceof AppError) {
    redirect("/admin/login");
  }
  return safeAction(
    async () => {
      const db = knex();
      const result = await db.transaction(async (trx) => {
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
          const fields = await dao.formFields.getByFormId(input.fromPreviousId as FormId, trx);

          // Track used question keys to prevent duplicates
          const usedQuestionKeys = new Set<string>();

          const formattedFields = fields.map((f, i) => {
            const candidateKey = f.question_key ?? generateQuestionKey(f.label, i);
            const finalQuestionKey = validateAndReserveQuestionKey(
              candidateKey,
              usedQuestionKeys,
              () => generateQuestionKey(f.label, i)
            );

            return {
              ...f,
              id: v4() as FormFieldId,
              question_key: finalQuestionKey,
              form_id: created.id as FormId,
            };
          });
          await trx<FormField>("form_field").insert(formattedFields);
        }

        // Fetch questions for the created form
        const questions = await dao.formFields.getByFormId(created.id);

        return {
          ...created,
          questions,
        } as FormWithQuestions;
      });

      revalidatePath(`/admin/${input.tenantId}/forms/${input.slug}`, "layout");
      return result;
    },
    {
      params: input,
      metricName: "action.admin.createVersion",
      session: maybeAdminSession,
    }
  );
}

/**
 * Saves a form definition: creates a new draft, updates an existing form in-place, or clones an existing form to a new draft when a breaking change is requested, and synchronizes the form's fields.
 *
 * When `formId` is not provided a new draft form is created (requires `slug`). When `breakingChange` is true the existing form is cloned into a new draft version and fields are copied; otherwise the form is updated in-place and its fields are reconciled (preserving existing field IDs and question keys when possible). Triggers revalidation of the admin forms page after persistence.
 *
 * @param input - SaveFormInput containing at minimum `tenantId`, `title`, and `questions`; may include `formId` to update an existing form, `slug` for new forms, and `breakingChange` to request cloning to a new draft.
 * @returns The created or updated `FormWithQuestions` record.
 * @throws AppError.unauthorized if the request is not authenticated.
 * @throws AppError.notFound if a specified `formId` does not exist.
 * @throws AppError.forbidden if the specified form does not belong to the provided tenant.
 * @throws AppError.badRequest if required input is missing (for example, `slug` when creating a new form).
 */
export async function saveForm(input: SaveFormInput) {
  const maybeAdminSession = await getAdminSession();
  if (maybeAdminSession instanceof AppError) {
    redirect("/admin/login");
  }
  return safeAction(
    async () => {
      console.log("input", input);
      // Validate input against the new zod schema
      const validatedInput = saveFormSchema.parse(input);

      const db = knex();

      const result = await db.transaction(async (trx) => {
        const dao = initDao(trx);

        let baseForm: Form | undefined;

        // Type guard: check if formId exists to narrow union type
        if ("formId" in validatedInput && validatedInput.formId) {
          baseForm = await dao.form.getById(validatedInput.formId, trx);
          if (!baseForm) throw AppError.notFound("Form not found");

          // Verify tenant ownership to prevent cross-tenant edits
          if (baseForm.tenant_id !== validatedInput.tenantId) {
            throw AppError.forbidden("Access denied: Form does not belong to the specified tenant");
          }
        }

        // Determine target form to update or clone
        let targetForm: Form;
        if (!baseForm) {
          if (!validatedInput.slug) throw AppError.badRequest("slug is required for new forms");
          // New slug folder: create version 1 draft
          const [created] = await trx<Form>("form")
            .insert({
              tenant_id: validatedInput.tenantId as TenantId,
              slug: validatedInput.slug,
              title: validatedInput.title,
              description: validatedInput.description ?? null,
              version: 1,
              state: "draft",
              schema_json: {},
            })
            .returning("*");
          targetForm = created;
        } else if (validatedInput.breakingChange) {
          // Clone to new draft version +1
          const [created] = await trx<Form>("form")
            .insert({
              tenant_id: baseForm.tenant_id as TenantId,
              slug: baseForm.slug,
              title: validatedInput.title ?? baseForm.title,
              description: validatedInput.description ?? baseForm.description,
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
            .update({
              title: validatedInput.title,
              description: validatedInput.description ?? null,
            })
            .returning("*");
          targetForm = updated;

          // Smart update of form fields - preserve existing IDs and question_keys
          await updateFormFields(trx, targetForm.id, input.questions);
        }

        // Insert questions for new forms and breaking changes
        if (!("formId" in validatedInput) || validatedInput.breakingChange) {
          // Note: We always use sequential positions (0, 1, 2, 3...) for new forms
          // The frontend ensures questions are in the correct order

          // Track used question keys to prevent duplicates
          const usedQuestionKeys = new Set<string>();

          for (let i = 0; i < validatedInput.questions.length; i++) {
            const q = validatedInput.questions[i];
            const position = i; // Always use sequential positions to avoid gaps

            const candidateKey = q.question_key ?? generateQuestionKey(q.label, position);
            const finalQuestionKey = validateAndReserveQuestionKey(
              candidateKey,
              usedQuestionKeys,
              () => generateQuestionKey(q.label, position)
            );

            await dao.formFields.create(
              {
                form_id: targetForm.id,
                position, // Use sequential position
                type: q.type,
                label: q.label,
                placeholder: q.placeholder ?? null,
                required: q.required ?? false,
                options: q.options ?? null,
                question_key: finalQuestionKey,
              },
              trx
            );
          }
        }

        // Fetch the questions for the target form to return complete FormWithQuestions
        const questions = await dao.formFields.getByFormId(targetForm.id);

        return {
          ...targetForm,
          questions,
        } as FormWithQuestions;
      });

      revalidatePath("/admin/forms", "page");
      return result;
    },
    {
      params: input as unknown as Record<string, unknown>,
      metricName: "action.admin.saveForm",
      session: maybeAdminSession,
    }
  );
}

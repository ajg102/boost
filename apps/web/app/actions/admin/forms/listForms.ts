"use server";

import { initDao, knex } from "@boost/db";

import { Form, FormField } from "@boost/types";
import { AppError, safeAction } from "models/error";
import { listFormsSchema } from "models/forms/admin-forms.zod";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";

export interface ListFormsInput {
  tenantId: string;
}

export interface FormWithQuestions extends Form {
  questions: FormField[];
}

export interface FormsBySlug {
  slug: string;
  versions: FormWithQuestions[]; // newest first
}

/**
 * Retrieve all forms for a tenant grouped by slug, with each form version annotated with its questions.
 *
 * Redirects to /admin/login when an admin session is not present.
 *
 * @param input - Payload containing the `tenantId` whose forms should be listed
 * @returns An array of `{ slug, versions }` entries where `versions` is an array of form objects (each including a `questions` array) ordered by version descending; the `"intake"` slug, if present, appears first
 */
export async function listForms(input: ListFormsInput) {
  const maybeAdminSession = await getAdminSession();
  return safeAction(
    async () => {
      if (maybeAdminSession instanceof AppError) {
        redirect("/admin/login");
      }

      // Validate input against the zod schema
      listFormsSchema.safeParse(input);

      const dao = initDao(knex());

      const forms = await dao.form.getByTenantId(input.tenantId);
      const formsBySlug = new Map<string, Form[]>();
      for (const f of forms) {
        const arr = formsBySlug.get(f.slug) || [];
        arr.push(f);
        formsBySlug.set(f.slug, arr);
      }

      const result: FormsBySlug[] = [];
      for (const [slug, arr] of formsBySlug.entries()) {
        // newest first by version
        arr.sort((a, b) => (b.version || 0) - (a.version || 0));
        const versions: FormWithQuestions[] = [];
        for (const f of arr) {
          const questions = await dao.formFields.getByFormId(f.id);
          versions.push({ ...f, questions });
        }
        result.push({ slug, versions });
      }

      // No specific path to revalidate here; caller can decide. Keeping the action side-effect free.
      // Always put the "intake" slug first, then sort the rest alphabetically
      return result.sort((a, b) => {
        if (a.slug === "intake" && b.slug !== "intake") return -1;
        if (b.slug === "intake" && a.slug !== "intake") return 1;
        return a.slug.localeCompare(b.slug);
      });
    },
    {
      params: input as unknown as Record<string, unknown>,
      metricName: "action.admin.listForms",
      session: maybeAdminSession instanceof AppError ? null : maybeAdminSession,
    }
  );
}

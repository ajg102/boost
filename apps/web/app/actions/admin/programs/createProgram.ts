"use server";

import { initDao, knex } from "@boost/db";
import { Program } from "@boost/types";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";
import { z } from "zod";

const createProgramSchema = z.object({
  tenantId: z.uuid(),
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .min(1)
    .max(255),
  name: z.string().min(1).max(255),
});

type CreateProgramInput = z.infer<typeof createProgramSchema>;

/**
 * Create a new program for a tenant and invalidate relevant admin cache paths.
 *
 * If the caller is not an authenticated admin, the function redirects to "/admin/login".
 *
 * @param input - Input containing `tenantId`, `slug`, and `name` for the new program
 * @returns The created `Program`, or an `AppError` when the tenant is not found or another error occurs
 */
export async function createProgram(input: CreateProgramInput) {
  const maybeAdminSession = await getAdminSession();
  return safeAction(
    async () => {
      if (maybeAdminSession instanceof AppError) {
        redirect("/admin/login");
      }
      const db = knex();

      const result = await db.transaction<Program | AppError>(async (trx) => {
        const validatedInput = createProgramSchema.parse(input);
        const dao = initDao(trx);

        const tenant = await dao.tenant.getTenantById(validatedInput.tenantId);
        if (!tenant) return AppError.notFound("Tenant not found");

        const created = await dao.program.create(
          {
            name: validatedInput.name,
            slug: validatedInput.slug,
            tenant_id: tenant.id,
          },
          trx
        );
        return created;
      });
      if (result instanceof AppError) return result;
      revalidatePath(`/admin`, "layout");
      revalidatePath(`/admin/${result.tenant_id}/programs`);
      return result;
    },
    {
      params: input,
      metricName: "action.admin.createProgram",
      session: maybeAdminSession instanceof AppError ? null : maybeAdminSession,
    }
  );
}

"use server";

import { OpenFgaDao, obj, user } from "@boost/openfga";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";
import { z } from "zod";

const updateUserRoleSchema = z.object({
  tenantId: z.string(),
  userId: z.string(),
  oldRole: z.enum(["owner", "editor", "viewer"]),
  role: z.enum(["owner", "editor", "viewer"]),
});

/**
 * Change a tenant user's role by revoking the previous role and granting a new one.
 *
 * Redirects to /admin/login if there is no admin session and revalidates the tenant's admin users page on success.
 *
 * @param input - Payload containing `tenantId`, `userId`, `oldRole`, and `role`
 * @returns The result of the wrapped action
 */
export async function updateUserRole(input: z.infer<typeof updateUserRoleSchema>) {
  const maybeAdminSession = await getAdminSession();
  if (maybeAdminSession instanceof AppError) {
    redirect("/admin/login");
  }

  return safeAction(
    async () => {
      const validatedInput = updateUserRoleSchema.parse(input);
      const openfga = new OpenFgaDao();

      const tenantObject = obj("tenant", validatedInput.tenantId);
      const userRef = user(validatedInput.userId);

      await openfga.upsert({
        object: tenantObject,
        oldRelation: validatedInput.oldRole,
        newRelation: validatedInput.role,
        user: userRef,
      });

      revalidatePath(`/admin/${validatedInput.tenantId}/users`, "page");
    },
    {
      params: input as unknown as Record<string, unknown>,
      metricName: "action.admin.updateUserRole",
      session: maybeAdminSession,
    }
  );
}
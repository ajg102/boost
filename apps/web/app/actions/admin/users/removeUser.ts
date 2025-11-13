"use server";

import { OpenFgaDao, obj, user } from "@boost/openfga";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";
import { z } from "zod";

const removeUserSchema = z.object({
  tenantId: z.string(),
  userId: z.string(),
  role: z.enum(["owner", "editor", "viewer"]),
});

export interface RemoveUserInput {
  tenantId: string;
  userId: string;
  role: "owner" | "editor" | "viewer";
}

/**
 * Remove a user from a tenant by revoking all their roles.
 *
 * @param input - Payload containing tenantId and userId
 */
export async function removeUser(input: RemoveUserInput) {
  const maybeAdminSession = await getAdminSession();
  if (maybeAdminSession instanceof AppError) {
    redirect("/admin/login");
  }

  return safeAction(
    async () => {
      const validatedInput = removeUserSchema.parse(input);
      const openfga = new OpenFgaDao();

      const tenantObject = obj("tenant", validatedInput.tenantId);
      const userRef = user(validatedInput.userId);

      await openfga.revoke({
        object: tenantObject,
        relation: validatedInput.role,
        user: userRef,
      });

      revalidatePath(`/admin/${validatedInput.tenantId}/users`, "page");
    },
    {
      params: input as unknown as Record<string, unknown>,
      metricName: "action.admin.removeUser",
      session: maybeAdminSession,
    }
  );
}

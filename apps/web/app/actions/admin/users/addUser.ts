"use server";

import { initDao, knex } from "@boost/db";
import { OpenFgaDao, obj, user } from "@boost/openfga";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";
import { z } from "zod";

const addUserSchema = z.object({
  tenantId: z.string(),
  email: z.email("Please enter a valid email address"),
  name: z.string().optional(),
  role: z.enum(["owner", "editor", "viewer"]),
});

export interface AddUserInput {
  tenantId: string;
  email: string;
  name?: string;
  role: "owner" | "editor" | "viewer";
}

/**
 * Add a user to a tenant with the specified role.
 * Creates the user in the database if they don't exist, then grants the permission in OpenFGA.
 *
 * @param input - Payload containing tenantId, email, optional name, and role
 * @returns The created or existing user
 */
export async function addUser(input: AddUserInput) {
  const maybeAdminSession = await getAdminSession();
  if (maybeAdminSession instanceof AppError) {
    redirect("/admin/login");
  }

  return safeAction(
    async () => {
      const validatedInput = addUserSchema.parse(input);
      const db = knex();
      const dao = initDao(db);
      const openfga = new OpenFgaDao();

      const tenant = await dao.tenant.getTenantById(validatedInput.tenantId);
      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      // Check if user exists by email
      let dbUser = await dao.user.getByEmail(validatedInput.email);

      // Create user if they don't exist
      if (!dbUser) {
        const firstName = validatedInput.name?.split(" ")[0] || null;
        const lastName = validatedInput.name?.split(" ")[1] || null;
        dbUser = await dao.user.create({
          email: validatedInput.email,
          name: validatedInput.name || null,
          first_name: firstName,
          last_name: lastName,
          is_anonymous: false,
        });
      }

      // check if user already has permission for this tenant
      const hasPermission = await openfga.read({
        object: obj("tenant", validatedInput.tenantId),
        user: user(dbUser.id),
      });

      if (hasPermission.length > 0) {
        return AppError.conflict(
          `User ${validatedInput.email} already has permission for this tenant`,
          { safeMessage: `User ${validatedInput.email} already has permission for this tenant` }
        );
      }

      // Grant permission in OpenFGA
      const tenantObject = obj("tenant", validatedInput.tenantId);
      await openfga.grant({
        object: tenantObject,
        relation: validatedInput.role,
        user: user(dbUser.id),
      });

      revalidatePath(`/admin/${validatedInput.tenantId}/users`, "page");
      return dbUser;
    },
    {
      params: input as unknown as Record<string, unknown>,
      metricName: "action.admin.addUser",
      session: maybeAdminSession,
    }
  );
}

"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao } from "@boost/openfga";
import { AppError, safeAction } from "models/error";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";
import { z } from "zod";

const listUsersSchema = z.object({
  tenantId: z.string(),
});

export interface TenantUser {
  userId: string;
  email: string | null;
  name: string | null;
  role: "owner" | "editor" | "viewer";
}

export interface ListUsersInput {
  tenantId: string;
}

/**
 * List all users for a tenant from OpenFGA, excluding system:root super admins.
 * Returns users with their roles (owner, editor, viewer) and user details from the database.
 *
 * @param input - Payload containing the `tenantId` whose users should be listed
 * @returns An array of tenant users with their roles and user details
 */
export async function listUsers(input: ListUsersInput) {
  const maybeAdminSession = await getAdminSession();
  if (maybeAdminSession instanceof AppError) {
    redirect("/admin/login");
  }

  return safeAction(
    async () => {
      const validatedInput = listUsersSchema.parse(input);
      const db = knex();
      const dao = initDao(db);
      const openfga = new OpenFgaDao();
      const userIds = new Map<string, "owner" | "editor" | "viewer">();

      const users = await openfga.read({
        object: obj("tenant", validatedInput.tenantId),
      });

      users.forEach((user) => {
        if (user.key.user) {
          const id = user.key.user.split(":")[1];
          if (id === "root") {
            return;
          }
          userIds.set(id, user.key.relation as "owner" | "editor" | "viewer");
        }
      });

      const userIdsArray = Array.from(userIds.keys());
      const dbUsers = await dao.user.getByIds(userIdsArray);

      const tenantUsers: TenantUser[] = dbUsers.map((user) => ({
        userId: user.id,
        email: user.email,
        name: user.name,
        role: userIds.get(user.id) as "owner" | "editor" | "viewer",
      }));
      return tenantUsers;
    },
    {
      params: input as unknown as Record<string, unknown>,
      metricName: "action.admin.listUsers",
      session: maybeAdminSession,
    }
  );
}

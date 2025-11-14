"use server";

import { knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { AppError, safeAction } from "models/error";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";

/**
 * Grant OpenFGA "super_admin" relation on the system root to every user listed in the `admin_user` table.
 *
 * If the current admin session is invalid, redirects to `/admin/login`.
 *
 * @returns The result produced by `safeAction` after attempting the batch grant.
 */
export async function setFGASysAccess() {
  const maybeAdminSession = await getAdminSession();
  if (maybeAdminSession instanceof AppError) {
    redirect("/admin/login");
  }

  return safeAction(
    async () => {
      const openfga = new OpenFgaDao();
      const db = knex();
      const superAdmins = await db("admin_user").select("user_id");
      const superAdminUsers = superAdmins.map((superAdmin) => ({
        user: user(superAdmin.user_id),
        relation: "super_admin",
        object: obj("system", "root"),
      }));
      await openfga.batchGrant(superAdminUsers);
    },
    {
      session: maybeAdminSession,
    }
  );
}
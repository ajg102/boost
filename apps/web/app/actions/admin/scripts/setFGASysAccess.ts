"use server";

import { knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { AppError, safeAction } from "models/error";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";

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

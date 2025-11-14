"use server";

import { knex } from "@boost/db";
import { obj, OpenFgaDao, SubjectRef } from "@boost/openfga";
import { AppError, safeAction } from "models/error";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";

/**
 * Grants the system root subject global access to every tenant in OpenFGA.
 *
 * @returns The result of the backfill operation. If the admin session is invalid, redirects the client to `/admin/login`.
 */
export async function backfillFGA() {
  const maybeAdminSession = await getAdminSession();
  if (maybeAdminSession instanceof AppError) {
    redirect("/admin/login");
  }

  return safeAction(async () => {
    const openfga = new OpenFgaDao();
    const db = knex();
    const tenants = await db("tenant").select("id");

    const tenantObjects = tenants.map((tenant) => ({
      user: "system:root" as SubjectRef,
      relation: "global",
      object: obj("tenant", tenant.id),
    }));
    await openfga.batchGrant(tenantObjects);
  });
}
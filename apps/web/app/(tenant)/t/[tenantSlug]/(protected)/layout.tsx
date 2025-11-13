import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { ThemeProvider } from "components/theme-provider";
import { notFound } from "next/navigation";
import React from "react";

async function TenantProtectedLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenantSlug: string }>;
}) {
  const session = await auth();
  const { tenantSlug } = await params;
  if (!session) {
    return notFound();
  }
  const db = knex();
  const dao = initDao(db);
  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
  if (!tenant) {
    return notFound();
  }
  const openfga = new OpenFgaDao();
  const allowed = await openfga.check({
    user: user(session.user.id),
    relation: "viewer",
    object: obj("tenant", tenant.id),
  });
  if (!allowed) {
    return notFound();
  }
  return <ThemeProvider>{children}</ThemeProvider>;
}

export default TenantProtectedLayout;

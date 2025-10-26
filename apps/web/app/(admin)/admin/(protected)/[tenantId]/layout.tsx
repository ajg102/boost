import { initDao, knex } from "@boost/db";

import { notFound } from "next/navigation";

const AdminTenantLayout = async ({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenantId: string }>;
}) => {
  const { tenantId } = await params;
  if (tenantId === "boost") {
    return <>{children}</>;
  }
  const dao = initDao(knex());
  const tenant = await dao.tenant.getTenantById(tenantId);
  if (!tenant) {
    notFound();
  }
  return <>{children}</>;
};

export default AdminTenantLayout;

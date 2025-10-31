import { initDao, knex } from "@boost/db";
import type { TenantPayment } from "@boost/types";

/**
 * Retrieves payment history for a tenant
 */
const getPaymentHistory = async (tenantId: string): Promise<TenantPayment[]> => {
  const dao = initDao(knex());
  return await dao.tenant.getPaymentHistory(tenantId);
};

export default getPaymentHistory;

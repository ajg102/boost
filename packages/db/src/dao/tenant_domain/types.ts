import { TenantDomain } from "@boost/types";
import type { Knex } from "knex";

export interface CreateTenantDomainParams {
  tenant_id: string;
  hostname: string;
  is_primary: boolean;
}

export interface ITenantDomainDao {
  getByTenantId(
    tenantId: string | ReadonlyArray<string>,
    trx?: Knex.Transaction
  ): Promise<TenantDomain[]>;
  create(params: CreateTenantDomainParams, trx?: Knex.Transaction): Promise<TenantDomain>;
}

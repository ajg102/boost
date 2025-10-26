import { TenantBrand, TenantId } from "@boost/types";
import type { Knex } from "knex";

export interface CreateTenantBrandParams {
  tenant_id: TenantId;
  theme_json: any;
  logo_url?: string | null;
}

export interface ITenantBrandDao {
  getByTenantId(tenantId: TenantId, trx?: Knex.Transaction): Promise<TenantBrand | undefined>;
  getByTenantId(tenantId: TenantId[], trx?: Knex.Transaction): Promise<TenantBrand[]>;
  create(params: CreateTenantBrandParams, trx?: Knex.Transaction): Promise<TenantBrand>;
  updateTenantBrand(
    tenantId: TenantId,
    tenantBrand: Partial<TenantBrand>,
    trx?: Knex.Transaction
  ): Promise<TenantBrand | undefined>;
}

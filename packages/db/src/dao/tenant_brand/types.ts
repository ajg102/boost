import { TenantBrand } from "@boost/types";
import type { Knex } from "knex";

export interface CreateTenantBrandParams {
  tenant_id: string;
  theme_json: any;
  logo_url?: string | null;
}

export interface ITenantBrandDao {
  getByTenantId(tenantId: string, trx?: Knex.Transaction): Promise<TenantBrand | undefined>;
  getByTenantId(tenantId: string[], trx?: Knex.Transaction): Promise<TenantBrand[]>;
  create(params: CreateTenantBrandParams, trx?: Knex.Transaction): Promise<TenantBrand>;
  updateTenantBrand(
    tenantId: string,
    tenantBrand: Partial<TenantBrand>,
    trx?: Knex.Transaction
  ): Promise<TenantBrand | undefined>;
}

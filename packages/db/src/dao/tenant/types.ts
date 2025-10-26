import { Tenant, TenantPlan, TenantState } from "@boost/types";
import type { Knex } from "knex";

export interface CreateTenantParams {
  slug: string;
  display_name: string;
  plan: TenantPlan;
  state: TenantState;
  tenant_email?: string[];
  country_code: string;
  region_code: string;
  city: string;
  zip_code: string;
}

export interface ITenantDao {
  getTenantBySlug(slug: string, trx?: Knex.Transaction): Promise<Tenant | undefined>;
  getAll(trx?: Knex.Transaction): Promise<Tenant[]>;
  getTenantById(id: string, trx?: Knex.Transaction): Promise<Tenant | undefined>;
  create(params: CreateTenantParams, trx?: Knex.Transaction): Promise<Tenant>;
  updateTenant(
    id: string,
    tenant: Partial<Tenant>,
    trx?: Knex.Transaction
  ): Promise<Tenant | undefined>;
}

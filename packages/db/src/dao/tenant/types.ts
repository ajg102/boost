import { Tenant } from "@/types/db";
import type { Knex } from "knex";

export interface CreateTenantParams {
  slug: string;
  display_name: string;
  plan: "free" | "pilot" | "paid" | "enterprise";
  state: "active" | "suspended";
  tenant_email?: string | null;
  version: number;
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

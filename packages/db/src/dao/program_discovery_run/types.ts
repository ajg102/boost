import type { Knex } from "knex";

export interface ProgramDiscoveryRunRecord {
  id: string;
  tenant_id: string;
  domain: string;
  sitemap_url: string;
  keywords: string[];
  parameters_json: Record<string, unknown>;
  estimated_cost: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface CreateProgramDiscoveryRunParams {
  tenant_id: string;
  domain: string;
  sitemap_url: string;
  keywords: string[];
  parameters_json: Record<string, unknown>;
  estimated_cost?: string | null;
}

export interface UpdateProgramDiscoveryRunParams {
  parameters_json?: Record<string, unknown>;
  estimated_cost?: string | null;
  updated_at?: Date;
}

export interface IProgramDiscoveryRunDao {
  create(params: CreateProgramDiscoveryRunParams, trx?: Knex.Transaction): Promise<ProgramDiscoveryRunRecord>;
  getById(id: string, trx?: Knex.Transaction): Promise<ProgramDiscoveryRunRecord | undefined>;
  listByTenant(
    tenantId: string,
    trx?: Knex.Transaction
  ): Promise<ProgramDiscoveryRunRecord[]>;
  listRecent(limit: number, trx?: Knex.Transaction): Promise<ProgramDiscoveryRunRecord[]>;
  update(
    id: string,
    params: UpdateProgramDiscoveryRunParams,
    trx?: Knex.Transaction
  ): Promise<ProgramDiscoveryRunRecord | undefined>;
}

import type { Knex } from "knex";

export interface ProgramScrapePlanRecord {
  id: string;
  tenant_id: string;
  target_url: string;
  hash: string;
  plan_json: unknown;
  last_used_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface CreateProgramScrapePlanParams {
  tenant_id: string;
  target_url: string;
  hash: string;
  plan_json: unknown;
}

export interface UpdateProgramScrapePlanParams {
  hash?: string;
  plan_json?: unknown;
  updated_at?: Date;
  last_used_at?: Date | null;
}

export interface IProgramScrapePlanDao {
  getByTenantAndUrl(
    tenantId: string,
    targetUrl: string,
    trx?: Knex.Transaction
  ): Promise<ProgramScrapePlanRecord | undefined>;
  create(
    params: CreateProgramScrapePlanParams,
    trx?: Knex.Transaction
  ): Promise<ProgramScrapePlanRecord>;
  update(
    id: string,
    params: UpdateProgramScrapePlanParams,
    trx?: Knex.Transaction
  ): Promise<ProgramScrapePlanRecord | undefined>;
}

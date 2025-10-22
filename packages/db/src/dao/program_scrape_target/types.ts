import type { Knex } from "knex";

export interface ProgramScrapeTargetRecord {
  id: string;
  tenant_id: string;
  target_url: string;
  tenant_label: string | null;
  focus_area: string | null;
  cadence_hours: number;
  enabled: boolean;
  last_enqueued_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface CreateProgramScrapeTargetParams {
  tenant_id: string;
  target_url: string;
  tenant_label?: string | null;
  focus_area?: string | null;
  cadence_hours?: number;
  enabled?: boolean;
}

export interface UpdateProgramScrapeTargetParams {
  tenant_label?: string | null;
  focus_area?: string | null;
  cadence_hours?: number;
  enabled?: boolean;
  last_enqueued_at?: Date | null;
  updated_at?: Date;
}

export interface IProgramScrapeTargetDao {
  listDue(now: Date, trx?: Knex.Transaction, limit?: number): Promise<ProgramScrapeTargetRecord[]>;
  markEnqueued(id: string, at: Date, trx?: Knex.Transaction): Promise<ProgramScrapeTargetRecord | undefined>;
  create(
    params: CreateProgramScrapeTargetParams,
    trx?: Knex.Transaction
  ): Promise<ProgramScrapeTargetRecord>;
  update(
    id: string,
    params: UpdateProgramScrapeTargetParams,
    trx?: Knex.Transaction
  ): Promise<ProgramScrapeTargetRecord | undefined>;
}

import type { Knex } from "knex";

export type ProgramScrapeRunStatus = "queued" | "running" | "success" | "failed";

export interface ProgramScrapeRunRecord {
  id: string;
  plan_id: string;
  status: ProgramScrapeRunStatus;
  summary: string | null;
  raw_payload_json: unknown;
  result_json: unknown;
  started_at: Date;
  completed_at: Date | null;
}

export interface CreateProgramScrapeRunParams {
  plan_id: string;
  status?: ProgramScrapeRunStatus;
  summary?: string | null;
  raw_payload_json?: unknown;
  result_json?: unknown;
  started_at?: Date;
}

export interface UpdateProgramScrapeRunParams {
  status?: ProgramScrapeRunStatus;
  summary?: string | null;
  raw_payload_json?: unknown;
  result_json?: unknown;
  completed_at?: Date | null;
}

export interface IProgramScrapeRunDao {
  create(
    params: CreateProgramScrapeRunParams,
    trx?: Knex.Transaction
  ): Promise<ProgramScrapeRunRecord>;
  update(
    id: string,
    params: UpdateProgramScrapeRunParams,
    trx?: Knex.Transaction
  ): Promise<ProgramScrapeRunRecord | undefined>;
}

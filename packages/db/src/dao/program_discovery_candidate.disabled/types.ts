import { ProgramDiscoveryStatus } from "@boost/types";
import type { Knex } from "knex";

export interface ProgramDiscoveryCandidateRecord {
  id: string;
  run_id: string;
  tenant_id: string;
  url: string;
  source: string;
  score: number;
  matched_keywords: string[];
  raw_metadata_json: Record<string, unknown>;
  status: ProgramDiscoveryStatus;
  reviewed_by: string | null;
  reviewed_at: Date | null;
  notes: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface CreateProgramDiscoveryCandidateParams {
  run_id: string;
  tenant_id: string;
  url: string;
  source?: string;
  score?: number;
  matched_keywords?: string[];
  raw_metadata_json?: Record<string, unknown>;
  status?: ProgramDiscoveryStatus;
}

export interface UpdateProgramDiscoveryCandidateParams {
  status?: ProgramDiscoveryStatus;
  reviewed_by?: string | null;
  reviewed_at?: Date | null;
  notes?: string | null;
  updated_at?: Date;
  raw_metadata_json?: Record<string, unknown>;
}

export interface ProgramDiscoveryCandidateFilter {
  statuses?: ProgramDiscoveryStatus[];
}

export interface IProgramDiscoveryCandidateDao {
  bulkInsert(
    candidates: CreateProgramDiscoveryCandidateParams[],
    trx?: Knex.Transaction
  ): Promise<ProgramDiscoveryCandidateRecord[]>;
  listByRun(
    runId: string,
    filter?: ProgramDiscoveryCandidateFilter,
    trx?: Knex.Transaction
  ): Promise<ProgramDiscoveryCandidateRecord[]>;
  update(
    id: string,
    params: UpdateProgramDiscoveryCandidateParams,
    trx?: Knex.Transaction
  ): Promise<ProgramDiscoveryCandidateRecord | undefined>;
  getById(id: string, trx?: Knex.Transaction): Promise<ProgramDiscoveryCandidateRecord | undefined>;
}

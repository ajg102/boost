import { Program } from "@/types/db";
import type { Knex } from "knex";

export interface CreateProgramParams {
  tenant_id: string;
  slug: string;
  name: string;
  summary?: string | null;
  metadata_json?: unknown;
  agent_config_json?: unknown;
  weight?: number;
  version_source?: string;
  version_reason?: string | null;
  raw_snapshot_json?: unknown;
  structured_metadata?: ProgramStructuredMetadataInput;
  plan_id?: string | null;
  run_id?: string | null;
}

export interface UpdateProgramParams {
  name?: string;
  summary?: string;
  agent_config_json?: unknown;
  metadata_json?: unknown;
  updated_at?: Date;
  weight?: number;
  version_source?: string;
  version_reason?: string | null;
  raw_snapshot_json?: unknown;
  structured_metadata?: ProgramStructuredMetadataInput;
  plan_id?: string | null;
  run_id?: string | null;
}

export interface ProgramStructuredMetadataInput {
  cost?: string | null;
  tags?: string[];
  duration?: string | null;
  location?: string | null;
  deadlines?: string[];
  eligibility?: string | null;
  program_url?: string | null;
  application_url?: string | null;
}

export interface IProgramDao {
  getByTenantId(tenantId: string | string[], trx?: Knex.Transaction): Promise<Program[]>;
  getByTenantAndSlug(
    tenantId: string,
    slug: string,
    trx?: Knex.Transaction
  ): Promise<Program | undefined>;
  create(params: CreateProgramParams, trx?: Knex.Transaction): Promise<Program>;
  update(
    id: string,
    params: UpdateProgramParams,
    trx?: Knex.Transaction
  ): Promise<Program | undefined>;
}

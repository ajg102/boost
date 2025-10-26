import type { ProgramDiscoveryStatus } from "@boost/types";
import type { Knex } from "knex";
import type {
  CreateProgramDiscoveryCandidateParams,
  IProgramDiscoveryCandidateDao,
  ProgramDiscoveryCandidateFilter,
  ProgramDiscoveryCandidateRecord,
  UpdateProgramDiscoveryCandidateParams,
} from "./types";

export class ProgramDiscoveryCandidateDao implements IProgramDiscoveryCandidateDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  async bulkInsert(
    candidates: CreateProgramDiscoveryCandidateParams[],
    trx?: Knex.Transaction
  ): Promise<ProgramDiscoveryCandidateRecord[]> {
    if (!candidates.length) {
      return [];
    }

    const sanitized = candidates.map((candidate) => ({
      ...candidate,
      source: candidate.source ?? "sitemap",
      score: candidate.score ?? 0,
      matched_keywords: candidate.matched_keywords ?? [],
      raw_metadata_json: candidate.raw_metadata_json ?? {},
      status: candidate.status ?? "pending",
    }));

    const rows = await this.db(trx)<ProgramDiscoveryCandidateRecord>("program_discovery_candidate")
      .insert(sanitized)
      .onConflict(["run_id", "url"])
      .ignore()
      .returning("*");

    return rows;
  }

  async listByRun(
    runId: string,
    filter?: ProgramDiscoveryCandidateFilter,
    trx?: Knex.Transaction
  ): Promise<ProgramDiscoveryCandidateRecord[]> {
    const query = this.db(trx)<ProgramDiscoveryCandidateRecord>("program_discovery_candidate")
      .where({ run_id: runId })
      .orderBy("score", "desc")
      .orderBy("url", "asc");

    if (filter?.statuses?.length) {
      query.whereIn("status", filter.statuses as ProgramDiscoveryStatus[]);
    }

    return await query;
  }

  async update(
    id: string,
    params: UpdateProgramDiscoveryCandidateParams,
    trx?: Knex.Transaction
  ): Promise<ProgramDiscoveryCandidateRecord | undefined> {
    if (Object.keys(params).length === 0) {
      return await this.getById(id, trx);
    }

    const [row] = await this.db(trx)<ProgramDiscoveryCandidateRecord>("program_discovery_candidate")
      .where({ id })
      .update({ ...params, updated_at: params.updated_at ?? new Date() })
      .returning("*");

    return row;
  }

  async getById(
    id: string,
    trx?: Knex.Transaction
  ): Promise<ProgramDiscoveryCandidateRecord | undefined> {
    return await this.db(trx)<ProgramDiscoveryCandidateRecord>("program_discovery_candidate")
      .where({ id })
      .first();
  }
}

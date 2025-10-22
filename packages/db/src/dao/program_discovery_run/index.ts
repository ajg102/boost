import type { Knex } from "knex";
import type {
  CreateProgramDiscoveryRunParams,
  IProgramDiscoveryRunDao,
  ProgramDiscoveryRunRecord,
  UpdateProgramDiscoveryRunParams,
} from "./types";

export class ProgramDiscoveryRunDao implements IProgramDiscoveryRunDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  async create(
    params: CreateProgramDiscoveryRunParams,
    trx?: Knex.Transaction
  ): Promise<ProgramDiscoveryRunRecord> {
    const payload = {
      ...params,
      keywords: params.keywords ?? [],
      parameters_json: params.parameters_json ?? {},
      estimated_cost: params.estimated_cost ?? null,
    };
    const [row] = await this.db(trx)<ProgramDiscoveryRunRecord>("program_discovery_run")
      .insert(payload)
      .returning("*");
    return row;
  }

  async getById(id: string, trx?: Knex.Transaction): Promise<ProgramDiscoveryRunRecord | undefined> {
    return await this.db(trx)<ProgramDiscoveryRunRecord>("program_discovery_run")
      .where({ id })
      .first();
  }

  async listByTenant(tenantId: string, trx?: Knex.Transaction): Promise<ProgramDiscoveryRunRecord[]> {
    return await this.db(trx)<ProgramDiscoveryRunRecord>("program_discovery_run")
      .where({ tenant_id: tenantId })
      .orderBy("created_at", "desc");
  }

  async listRecent(limit: number, trx?: Knex.Transaction): Promise<ProgramDiscoveryRunRecord[]> {
    return await this.db(trx)<ProgramDiscoveryRunRecord>("program_discovery_run")
      .orderBy("created_at", "desc")
      .limit(limit);
  }

  async update(
    id: string,
    params: UpdateProgramDiscoveryRunParams,
    trx?: Knex.Transaction
  ): Promise<ProgramDiscoveryRunRecord | undefined> {
    if (Object.keys(params).length === 0) {
      return await this.getById(id, trx);
    }
    const [row] = await this.db(trx)<ProgramDiscoveryRunRecord>("program_discovery_run")
      .where({ id })
      .update({ ...params, updated_at: params.updated_at ?? new Date() })
      .returning("*");
    return row;
  }
}

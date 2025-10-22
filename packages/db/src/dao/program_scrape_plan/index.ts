import type { Knex } from "knex";
import type {
  CreateProgramScrapePlanParams,
  IProgramScrapePlanDao,
  ProgramScrapePlanRecord,
  UpdateProgramScrapePlanParams,
} from "./types";

export class ProgramScrapePlanDao implements IProgramScrapePlanDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  async getByTenantAndUrl(
    tenantId: string,
    targetUrl: string,
    trx?: Knex.Transaction
  ): Promise<ProgramScrapePlanRecord | undefined> {
    return await this.db(trx)<ProgramScrapePlanRecord>("program_scrape_plan")
      .where({ tenant_id: tenantId, target_url: targetUrl })
      .first();
  }

  async create(
    params: CreateProgramScrapePlanParams,
    trx?: Knex.Transaction
  ): Promise<ProgramScrapePlanRecord> {
    const [row] = await this.db(trx)<ProgramScrapePlanRecord>("program_scrape_plan")
      .insert(params)
      .returning("*");
    return row;
  }

  async update(
    id: string,
    params: UpdateProgramScrapePlanParams,
    trx?: Knex.Transaction
  ): Promise<ProgramScrapePlanRecord | undefined> {
    const [row] = await this.db(trx)<ProgramScrapePlanRecord>("program_scrape_plan")
      .where({ id })
      .update({ ...params, updated_at: params.updated_at ?? new Date() })
      .returning("*");
    return row;
  }
}

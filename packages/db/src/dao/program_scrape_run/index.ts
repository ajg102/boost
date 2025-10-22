import type { Knex } from "knex";
import type {
  CreateProgramScrapeRunParams,
  IProgramScrapeRunDao,
  ProgramScrapeRunRecord,
  UpdateProgramScrapeRunParams,
} from "./types";

export class ProgramScrapeRunDao implements IProgramScrapeRunDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  async create(
    params: CreateProgramScrapeRunParams,
    trx?: Knex.Transaction
  ): Promise<ProgramScrapeRunRecord> {
    const payload = {
      status: params.status ?? "queued",
      summary: params.summary ?? null,
      raw_payload_json: params.raw_payload_json ?? {},
      result_json: params.result_json ?? {},
      started_at: params.started_at ?? new Date(),
      plan_id: params.plan_id,
    } satisfies CreateProgramScrapeRunParams & { plan_id: string };

    const [row] = await this.db(trx)<ProgramScrapeRunRecord>("program_scrape_run")
      .insert(payload)
      .returning("*");
    return row;
  }

  async update(
    id: string,
    params: UpdateProgramScrapeRunParams,
    trx?: Knex.Transaction
  ): Promise<ProgramScrapeRunRecord | undefined> {
    const [row] = await this.db(trx)<ProgramScrapeRunRecord>("program_scrape_run")
      .where({ id })
      .update(params)
      .returning("*");
    return row;
  }
}

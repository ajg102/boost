import type { Knex } from "knex";
import type {
  CreateProgramScrapeTargetParams,
  IProgramScrapeTargetDao,
  ProgramScrapeTargetRecord,
  UpdateProgramScrapeTargetParams,
} from "./types";

export class ProgramScrapeTargetDao implements IProgramScrapeTargetDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  async listDue(now: Date, trx?: Knex.Transaction, limit = 50) {
    const db = this.db(trx);
    const rows = await db<ProgramScrapeTargetRecord>("program_scrape_target")
      .where({ enabled: true })
      .andWhere((qb) =>
        qb.whereNull("last_enqueued_at").orWhereRaw(
          "last_enqueued_at <= ?::timestamp - (cadence_hours * interval '1 hour')",
          [now.toISOString()]
        )
      )
      .orderByRaw("COALESCE(last_enqueued_at, to_timestamp(0)) ASC")
      .limit(limit);

    return rows;
  }

  async markEnqueued(id: string, at: Date, trx?: Knex.Transaction) {
    const db = this.db(trx);
    const [record] = await db<ProgramScrapeTargetRecord>("program_scrape_target")
      .where({ id })
      .update({ last_enqueued_at: at, updated_at: at })
      .returning("*");
    return record;
  }

  async create(params: CreateProgramScrapeTargetParams, trx?: Knex.Transaction) {
    const db = this.db(trx);
    const payload = {
      tenant_id: params.tenant_id,
      target_url: params.target_url,
      tenant_label: params.tenant_label ?? null,
      focus_area: params.focus_area ?? null,
      cadence_hours: params.cadence_hours ?? 24,
      enabled: params.enabled ?? true,
    } satisfies CreateProgramScrapeTargetParams;

    const [record] = await db<ProgramScrapeTargetRecord>("program_scrape_target")
      .insert(payload)
      .returning("*");
    return record;
  }

  async update(id: string, params: UpdateProgramScrapeTargetParams, trx?: Knex.Transaction) {
    const db = this.db(trx);
    const [record] = await db<ProgramScrapeTargetRecord>("program_scrape_target")
      .where({ id })
      .update({ ...params, updated_at: params.updated_at ?? new Date() })
      .returning("*");
    return record;
  }
}

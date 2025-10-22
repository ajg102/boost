import type { Knex } from "knex";
import { randomUUID } from "node:crypto";
import type { Program, ProgramMetadata, ProgramVersion } from "../../types/db";
import type {
  CreateProgramParams,
  IProgramDao,
  ProgramStructuredMetadataInput,
  UpdateProgramParams,
} from "./types";

type ProgramWithRelations = Program & {
  metadata_json: Record<string, unknown>;
};

type StructuredMetadata = {
  cost: string;
  tags: string[];
  duration: string;
  location: string;
  deadlines: string[];
  eligibility: string;
  program_url: string | null;
  application_url: string | null;
};

const DEFAULT_STRUCTURED: StructuredMetadata = {
  cost: "Not stated",
  tags: [],
  duration: "Not stated",
  location: "Not stated",
  deadlines: [],
  eligibility: "Not stated",
  program_url: null,
  application_url: null,
};

function normalizeStructuredMetadata(
  metadataJson: unknown,
  overrides?: ProgramStructuredMetadataInput
): StructuredMetadata {
  const source =
    typeof metadataJson === "object" && metadataJson !== null ? (metadataJson as any) : {};
  const base: StructuredMetadata = {
    cost:
      typeof source.cost === "string" && source.cost.trim().length > 0
        ? source.cost
        : DEFAULT_STRUCTURED.cost,
    tags: Array.isArray(source.tags)
      ? source.tags.map((tag: unknown) => String(tag))
      : DEFAULT_STRUCTURED.tags,
    duration:
      typeof source.duration === "string" && source.duration.trim().length > 0
        ? source.duration
        : DEFAULT_STRUCTURED.duration,
    location:
      typeof source.location === "string" && source.location.trim().length > 0
        ? source.location
        : DEFAULT_STRUCTURED.location,
    deadlines: Array.isArray(source.deadlines)
      ? source.deadlines.map((deadline: unknown) => String(deadline))
      : DEFAULT_STRUCTURED.deadlines,
    eligibility:
      typeof source.eligibility === "string" && source.eligibility.trim().length > 0
        ? source.eligibility
        : DEFAULT_STRUCTURED.eligibility,
    program_url:
      typeof source.program_url === "string" ? source.program_url : DEFAULT_STRUCTURED.program_url,
    application_url:
      typeof source.application_url === "string"
        ? source.application_url
        : DEFAULT_STRUCTURED.application_url,
  };

  if (!overrides) {
    return base;
  }

  return {
    cost: overrides.cost ?? base.cost,
    tags: overrides.tags ?? base.tags,
    duration: overrides.duration ?? base.duration,
    location: overrides.location ?? base.location,
    deadlines: overrides.deadlines ?? base.deadlines,
    eligibility: overrides.eligibility ?? base.eligibility,
    program_url: overrides.program_url ?? base.program_url,
    application_url: overrides.application_url ?? base.application_url,
  };
}

function decimalToNumber(value: string | number | null | undefined, fallback = 1) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  return fallback;
}

/**
 * Data Access Object for program operations.
 * Provides methods to interact with the program table in the database.
 */
export class ProgramDao implements IProgramDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  private async getProgram(
    id: string,
    trx?: Knex.Transaction
  ): Promise<ProgramWithRelations | undefined> {
    const row = await this.db(trx)<Program>("program").where("id", id).first();
    if (!row) return undefined;
    return {
      ...row,
      metadata_json:
        (row.metadata_json as Record<string, unknown> | null | undefined) ??
        ({} as Record<string, unknown>),
    };
  }

  private async getNextVersionNumber(programId: string, trx: Knex.Transaction) {
    const result = await this.db(trx)<{ max: number }>("program_version")
      .where("program_id", programId)
      .max<{ max: number }>("version as max")
      .first();
    return (result?.max ?? 0) + 1;
  }

  private async insertVersion(
    programId: string,
    base: {
      name: string;
      summary: string | null;
      metadataJson: Record<string, unknown>;
      weight: number;
    },
    params: CreateProgramParams | UpdateProgramParams,
    trx: Knex.Transaction,
    now: Date,
    forcedId?: string
  ) {
    await this.db(trx)<Program>("program").where({ id: programId }).forUpdate().first("id");
    const versionNumber = await this.getNextVersionNumber(programId, trx);
    const payload: Partial<ProgramVersion> & {
      program_id: string;
      version: number;
      source: string;
      metadata_json: Record<string, unknown>;
      weight: string;
      raw_snapshot_json: unknown;
      effective_from: Date;
      is_current: boolean;
    } = {
      program_id: programId,
      version: versionNumber,
      source: params.version_source ?? "manual",
      change_reason: params.version_reason ?? null,
      name: base.name,
      summary: base.summary,
      metadata_json: base.metadataJson,
      weight: String(base.weight),
      raw_snapshot_json: params.raw_snapshot_json ?? {
        metadata_json: base.metadataJson,
      },
      plan_id: params.plan_id ?? null,
      run_id: params.run_id ?? null,
      effective_from: now,
      is_current: true,
    };

    if (forcedId) {
      (payload as any).id = forcedId;
    }

    const [version] = await this.db(trx)<ProgramVersion>("program_version")
      .insert(payload)
      .returning("*");

    return version;
  }

  private async retireCurrentVersion(programId: string, trx: Knex.Transaction, now: Date) {
    await this.db(trx)<ProgramVersion>("program_version")
      .where({ program_id: programId, is_current: true })
      .update({ is_current: false, effective_to: now, updated_at: now });
  }

  private async upsertStructuredMetadata(
    programId: string,
    versionId: string,
    structured: StructuredMetadata,
    trx: Knex.Transaction,
    now: Date
  ) {
    await this.db(trx)<ProgramMetadata>("program_metadata")
      .where({ program_id: programId, is_current: true })
      .update({ is_current: false, valid_to: now, updated_at: now });

    await this.db(trx)<ProgramMetadata>("program_metadata")
      .insert({
        program_id: programId,
        program_version_id: versionId,
        cost: structured.cost,
        tags: structured.tags,
        duration: structured.duration,
        location: structured.location,
        deadlines: structured.deadlines,
        eligibility: structured.eligibility,
        program_url: structured.program_url,
        application_url: structured.application_url,
        valid_from: now,
        valid_to: null,
        is_current: true,
      })
      .returning("id");
  }

  /**
   * Retrieves programs by tenant ID(s).
   *
   * @param tenantId - Single tenant ID or array of tenant IDs
   * @param trx - Optional database transaction
   * @returns Array of programs belonging to the specified tenant(s)
   */
  async getByTenantId(tenantId: string | string[], trx?: Knex.Transaction): Promise<Program[]> {
    const db = this.db(trx);

    if (Array.isArray(tenantId)) {
      if (tenantId.length === 0) {
        return []; // Return empty array immediately for empty tenant ID array
      }
      return await db<Program>("program").whereIn("tenant_id", tenantId);
    } else {
      return await db<Program>("program").where("tenant_id", tenantId);
    }
  }

  async getByTenantAndSlug(
    tenantId: string,
    slug: string,
    trx?: Knex.Transaction
  ): Promise<Program | undefined> {
    const db = this.db(trx);
    return await db<Program>("program")
      .where({ tenant_id: tenantId })
      .andWhereRaw("slug = ?", [slug])
      .first();
  }

  /**
   * Creates a new program in the database.
   *
   * @param params - The parameters for creating the program
   * @param trx - Optional database transaction
   * @returns The created program record
   */
  async create(params: CreateProgramParams, trx?: Knex.Transaction): Promise<Program> {
    const tx = trx ?? (await this.k.transaction());
    try {
      const metadataJson = (params.metadata_json as Record<string, unknown>) ?? {};
      const structured = normalizeStructuredMetadata(metadataJson, params.structured_metadata);
      const now = new Date();
      const weight = params.weight ?? 1;
      const programId = randomUUID();
      const versionId = randomUUID();

      const [program] = await this.db(tx)<Program>("program")
        .insert({
          id: programId,
          tenant_id: params.tenant_id,
          slug: params.slug,
          name: params.name,
          summary: params.summary ?? null,
          metadata_json: metadataJson,
          agent_config_json: params.agent_config_json ?? null,
          current_version_id: versionId,
          current_weight: String(weight),
          created_at: now,
          updated_at: now,
        })
        .returning("*");

      const version = await this.insertVersion(
        program.id,
        { name: program.name, summary: program.summary, metadataJson, weight },
        params,
        tx,
        now,
        versionId
      );

      await this.upsertStructuredMetadata(program.id, version.id, structured, tx, now);

      if (!trx) {
        await tx.commit();
      }

      return {
        ...program,
        current_version_id: version.id,
        current_weight: String(version.weight),
        metadata_json: metadataJson,
      };
    } catch (error) {
      if (!trx) {
        await tx.rollback();
      }
      throw error;
    }
  }

  /**
   * Updates a program with the provided parameters.
   *
   * @param id - The unique identifier for the program
   * @param params - The parameters to update
   * @param trx - Optional database transaction
   * @returns The updated program, or undefined if not found
   */
  async update(
    id: string,
    params: UpdateProgramParams,
    trx?: Knex.Transaction
  ): Promise<Program | undefined> {
    const existing = await this.getProgram(id, trx);
    if (!existing) {
      return undefined;
    }

    const tx = trx ?? (await this.k.transaction());
    try {
      const now = params.updated_at ?? new Date();
      const metadataJson =
        (params.metadata_json as Record<string, unknown>) ?? existing.metadata_json;
      const structured = normalizeStructuredMetadata(metadataJson, params.structured_metadata);
      const targetName = params.name ?? existing.name;
      const targetSummary = params.summary ?? existing.summary;
      const targetWeight = params.weight ?? decimalToNumber(existing.current_weight, 1);
      const weightChanged = targetWeight !== decimalToNumber(existing.current_weight, 1);
      const nameChanged = targetName !== existing.name;
      const summaryChanged = targetSummary !== existing.summary;
      const metadataChanged =
        JSON.stringify(existing.metadata_json) !== JSON.stringify(metadataJson);

      const shouldVersion = weightChanged || nameChanged || summaryChanged || metadataChanged;

      let versionRecord: ProgramVersion | undefined;

      if (shouldVersion) {
        await this.retireCurrentVersion(id, tx, now);
        versionRecord = await this.insertVersion(
          id,
          {
            name: targetName,
            summary: targetSummary ?? null,
            metadataJson,
            weight: targetWeight,
          },
          params,
          tx,
          now
        );

        await this.db(tx)<Program>("program")
          .where({ id })
          .update({
            name: targetName,
            summary: targetSummary,
            metadata_json: metadataJson,
            agent_config_json: params.agent_config_json ?? existing.agent_config_json,
            updated_at: now,
            current_version_id: versionRecord.id,
            current_weight: String(versionRecord.weight),
          });

        await this.upsertStructuredMetadata(id, versionRecord.id, structured, tx, now);
      } else {
        await this.db(tx)<Program>("program")
          .where({ id })
          .update({
            name: targetName,
            summary: targetSummary,
            metadata_json: metadataJson,
            agent_config_json: params.agent_config_json ?? existing.agent_config_json,
            updated_at: now,
          });
      }

      const updatedProgram = await this.getProgram(id, tx);

      if (!trx) {
        await tx.commit();
      }

      return updatedProgram as Program | undefined;
    } catch (error) {
      if (!trx) {
        await tx.rollback();
      }
      throw error;
    }
  }
}

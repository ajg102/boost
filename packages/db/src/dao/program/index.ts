import type {
  Program,
  ProgramCurrent,
  ProgramVersion,
  ProgramVersionInitializer,
  ProgramVersionMutator,
} from "@boost/types";
import type { Knex } from "knex";
import { randomUUID } from "node:crypto";
import type { IProgramDao } from "./types";

/**
 * Data Access Object for program operations.
 * Provides methods to interact with the program table in the database using SCD2 pattern.
 */
export class ProgramDao implements IProgramDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  private async getNextVersionNumber(programId: string, trx: Knex.Transaction) {
    const result = await this.db(trx)<{ max: number }>("program_version")
      .where("program_id", programId)
      .max<{ max: number }>("version as max")
      .first();
    return (result?.max ?? 0) + 1;
  }

  private async retireCurrentVersion(programId: string, trx: Knex.Transaction, now: Date) {
    await this.db(trx)<ProgramVersion>("program_version")
      .where("program_id", programId)
      .andWhere("is_current", true)
      .update({ valid_to: now });
  }

  /**
   * Retrieves current programs by tenant ID(s).
   *
   * @param tenantId - Single tenant ID or array of tenant IDs
   * @param trx - Optional database transaction
   * @returns Array of current programs belonging to the specified tenant(s)
   */
  async getByTenantId(
    tenantId: string | string[],
    trx?: Knex.Transaction
  ): Promise<ProgramCurrent[]> {
    const db = this.db(trx);

    if (Array.isArray(tenantId)) {
      if (tenantId.length === 0) {
        return []; // Return empty array immediately for empty tenant ID array
      }
      return await db<ProgramCurrent>("program_current").whereIn("tenant_id", tenantId);
    } else {
      return await db<ProgramCurrent>("program_current").where("tenant_id", tenantId);
    }
  }

  async getByTenantAndSlug(
    tenantId: string,
    slug: string,
    trx?: Knex.Transaction
  ): Promise<ProgramCurrent | undefined> {
    const db = this.db(trx);
    return await db<ProgramCurrent>("program_current")
      .where("tenant_id", tenantId)
      .andWhere("slug", slug)
      .first();
  }

  /**
   * Creates a new program in the database.
   *
   * @param params - The parameters for creating the program
   * @param trx - Optional database transaction
   * @returns The created program record
   */
  async create(params: ProgramVersionInitializer, trx?: Knex.Transaction): Promise<Program> {
    const tx = trx ?? (await this.k.transaction());
    try {
      const now = new Date();
      const programId = randomUUID();
      const versionId = randomUUID();

      // Create the program anchor record
      const [program] = await this.db(tx)<Program>("program")
        .insert({
          id: programId as any,
          tenant_id: params.tenant_id,
          created_at: now,
        })
        .returning("*");

      // Create the initial program version
      await this.db(tx)<ProgramVersion>("program_version")
        .insert({
          id: versionId as any,
          program_id: programId as any,
          tenant_id: params.tenant_id,
          name: params.name,
          summary: params.summary ?? null,
          slug: params.slug,
          cost: params.cost ?? "Not stated",
          tags: params.tags ?? [],
          duration: params.duration ?? "Not stated",
          location: params.location ?? "Not stated",
          deadlines: params.deadlines ?? [],
          eligibility: params.eligibility ?? "Not stated",
          program_url: params.program_url ?? null,
          application_url: params.application_url ?? null,
          valid_from: now,
          valid_to: null,
          version: 1,
          agent_config_json: params.agent_config_json ?? {
            weight: 1.0,
            eligibility: { exclude_if: [], tags_any_of: [] },
            available_to_agent: true,
          },
        })
        .returning("*");

      if (!trx) {
        await tx.commit();
      }

      return program;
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
    params: ProgramVersionMutator,
    trx?: Knex.Transaction
  ): Promise<Program | undefined> {
    // Check if program exists
    const existingProgram = await this.db(trx)<Program>("program").where("id", id).first();
    if (!existingProgram) {
      return undefined;
    }

    const tx = trx ?? (await this.k.transaction());
    try {
      const now = new Date();

      // Get current version to check if we need to create a new version
      const currentVersion = await this.db(tx)<ProgramVersion>("program_version")
        .where("program_id", id)
        .andWhere("is_current", true)
        .first();

      if (!currentVersion) {
        throw new Error(`No current version found for program ${id}`);
      }

      // Check if any significant fields have changed that require a new version
      const hasChanges =
        (params.name && params.name !== currentVersion.name) ||
        (params.summary !== undefined && params.summary !== currentVersion.summary) ||
        (params.slug && params.slug !== currentVersion.slug) ||
        (params.cost && params.cost !== currentVersion.cost) ||
        (params.tags && JSON.stringify(params.tags) !== JSON.stringify(currentVersion.tags)) ||
        (params.duration && params.duration !== currentVersion.duration) ||
        (params.location && params.location !== currentVersion.location) ||
        (params.deadlines &&
          JSON.stringify(params.deadlines) !== JSON.stringify(currentVersion.deadlines)) ||
        (params.eligibility && params.eligibility !== currentVersion.eligibility) ||
        (params.program_url !== undefined && params.program_url !== currentVersion.program_url) ||
        (params.application_url !== undefined &&
          params.application_url !== currentVersion.application_url) ||
        (params.agent_config_json &&
          JSON.stringify(params.agent_config_json) !==
            JSON.stringify(currentVersion.agent_config_json));

      if (hasChanges) {
        // Retire current version
        await this.retireCurrentVersion(id, tx, now);

        // Create new version
        const nextVersion = await this.getNextVersionNumber(id, tx);
        const [newVersion] = await this.db(tx)<ProgramVersion>("program_version")
          .insert({
            program_id: id as any,
            tenant_id: currentVersion.tenant_id,
            name: params.name ?? currentVersion.name,
            summary: params.summary ?? currentVersion.summary,
            slug: params.slug ?? currentVersion.slug,
            cost: params.cost ?? currentVersion.cost,
            tags: params.tags ?? currentVersion.tags,
            duration: params.duration ?? currentVersion.duration,
            location: params.location ?? currentVersion.location,
            deadlines: params.deadlines ?? currentVersion.deadlines,
            eligibility: params.eligibility ?? currentVersion.eligibility,
            program_url: params.program_url ?? currentVersion.program_url,
            application_url: params.application_url ?? currentVersion.application_url,
            valid_from: now,
            valid_to: null,
            version: nextVersion,
            agent_config_json: params.agent_config_json ?? currentVersion.agent_config_json,
          })
          .returning("*");
      }

      if (!trx) {
        await tx.commit();
      }

      return existingProgram;
    } catch (error) {
      if (!trx) {
        await tx.rollback();
      }
      throw error;
    }
  }
}

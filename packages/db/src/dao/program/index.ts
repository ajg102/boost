import type {
  Program,
  ProgramCurrent,
  ProgramId,
  ProgramVersion,
  ProgramVersionInitializer,
  ProgramVersionMutator,
} from "@boost/types";
import type { Knex } from "knex";
import { randomUUID } from "node:crypto";
import type { IProgramDao } from "./types";

/**
 * Determine whether two values are deeply equal.
 *
 * Compares primitives, arrays, plain objects, and Date objects by value; treats `null` and `undefined` distinctly.
 *
 * @param a - The first value to compare
 * @param b - The second value to compare
 * @returns `true` if `a` and `b` are deeply equal, `false` otherwise.
 */
function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;

  if (a == null || b == null) return a === b;

  // Handle Date objects by comparing timestamps
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }

  // If one is a Date and the other is not, they're not equal
  if (a instanceof Date || b instanceof Date) {
    return false;
  }

  if (typeof a !== typeof b) return false;

  if (typeof a !== "object") return a === b;

  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((item, index) => deepEqual(item, b[index]));
  }

  if (Array.isArray(a) || Array.isArray(b)) return false;

  const keysA = Object.keys(a as Record<string, unknown>);
  const keysB = Object.keys(b as Record<string, unknown>);

  if (keysA.length !== keysB.length) return false;

  return keysA.every(
    (key) =>
      keysB.includes(key) &&
      deepEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])
  );
}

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
      .andWhere("is_current", true)
      .first();
  }

  /**
   * Retrieves a program by its unique identifier.
   *
   * @param id - The unique identifier for the program
   * @param trx - Optional database transaction
   * @returns The program if found, undefined otherwise
   */
  async getById(id: string, trx?: Knex.Transaction): Promise<ProgramVersion | undefined> {
    const db = this.db(trx);
    return db<ProgramVersion>("program_version")
      .where("program_id", id)
      .andWhere("is_current", true)
      .first();
  }

  /**
   * Creates a new program in the database.
   *
   * @param params - The parameters for creating the program
   * @param trx - Optional database transaction
   * @returns The created program record
   */
  async create(
    params: Omit<ProgramVersionInitializer, "program_id">,
    trx?: Knex.Transaction
  ): Promise<Program> {
    const db = this.db(trx);

    const now = new Date();
    const programId = randomUUID();

    // Create the program anchor record
    return db.transaction<Program>(async (trx) => {
      const [program] = await trx<Program>("program")
        .insert({
          id: programId as ProgramId,
          tenant_id: params.tenant_id,
        })
        .returning("*");

      // Create the initial program version
      await trx<ProgramVersion>("program_version")
        .insert({
          program_id: program.id,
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

      return program;
    });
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
    const db = this.db(trx);
    const existingProgram = await db<Program>("program").where("id", id).first();
    if (!existingProgram) {
      return undefined;
    }
    const currentVersion = await db<ProgramVersion>("program_version")
      .where("program_id", id)
      .andWhere("is_current", true)
      .first();
    if (!currentVersion) {
      return undefined;
    }
    const hasChanges = Object.keys(params).some((key) => {
      const paramValue = params[key as keyof ProgramVersionMutator];
      const currentValue = currentVersion[key as keyof ProgramVersion];
      return !deepEqual(paramValue, currentValue);
    });

    if (!hasChanges) {
      return existingProgram;
    }
    await db.transaction(async (trx) => {
      // Retire current version
      const now = new Date();
      await this.retireCurrentVersion(id, trx, now);

      // Create new version
      const nextVersion = await this.getNextVersionNumber(id, trx);
      await trx<ProgramVersion>("program_version")
        .insert({
          program_id: id as ProgramId,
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
    });
    return existingProgram;
  }
}
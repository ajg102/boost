import { Form, FormMutator, FormState } from "@boost/types";
import type { Knex } from "knex";
import { toResponse } from "../../helpers/toResponse";
import type { CreateFormParams, IFormDao } from "./types";

/**
 * Data Access Object for form operations.
 * Provides methods to interact with the form table in the database.
 */
export class FormDao implements IFormDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  /**
   * Retrieves forms by tenant ID(s).
   *
   * @param tenantId - Single tenant ID or array of tenant IDs
   * @param trx - Optional database transaction
   * @returns Array of forms belonging to the specified tenant(s)
   */
  async getByTenantId(tenantId: string | string[], trx?: Knex.Transaction): Promise<Form[]> {
    const db = this.db(trx);
    const q = db<Form>("form");

    if (Array.isArray(tenantId)) {
      q.whereIn("tenant_id", tenantId);
    } else {
      q.where("tenant_id", tenantId);
    }

    return q;
  }

  /**
   * Retrieves forms by tenant ID and slug, ordered by version (newest first).
   *
   * @param tenantId - The tenant ID
   * @param slug - The form slug
   * @param trx - Optional database transaction
   * @returns Array of forms matching the tenant and slug, ordered by version descending
   */
  async getByTenantIdAndSlug(
    tenantId: string,
    slug: string,
    trx?: Knex.Transaction
  ): Promise<Form[]> {
    const db = this.db(trx);
    return db<Form>("form")
      .where("tenant_id", tenantId)
      .where("slug", slug)
      .orderBy("version", "desc");
  }

  /**
   * Retrieves a specific form version by tenant ID, slug, and optional version ID.
   * If no version ID is provided, returns the published version.
   *
   * @param tenantId - The tenant ID
   * @param slug - The form slug
   * @param versionId - Optional specific version ID to retrieve
   * @param trx - Optional database transaction
   * @returns The form if found, undefined otherwise
   */
  async getByVersionId(
    tenantId: string,
    slug: string,
    versionId?: string,
    trx?: Knex.Transaction
  ): Promise<Form | undefined> {
    const db = this.db(trx);
    const q = db<Form>("form").where("slug", slug).where("tenant_id", tenantId).first();

    if (versionId) {
      q.where("id", versionId);
    } else {
      q.where("state", "published");
    }

    return await q;
  }

  /**
   * Retrieves a form by its unique identifier.
   *
   * @param id - The unique form identifier
   * @param trx - Optional database transaction
   * @returns The form if found, undefined otherwise
   */
  async getById(id: string, trx?: Knex.Transaction): Promise<Form | undefined> {
    const db = this.db(trx);
    return db<Form>("form").where("id", id).first();
  }

  /**
   * Creates a new form in the database.
   *
   * @param params - The parameters for creating the form
   * @param trx - Optional database transaction
   * @returns The created form record
   */
  async create(params: CreateFormParams, trx?: Knex.Transaction) {
    const db = this.db(trx);
    const res = await db("form").insert(params).returning<Form[]>("*").runSafe();
    return toResponse(res);
  }

  async update(
    id: string,
    tenantId: string,
    params: Omit<FormMutator, "id" | "version" | "tenant_id" | "created_at" | "updated_at">,
    trx?: Knex.Transaction
  ) {
    const db = this.db(trx);
    const res = await db<Form>("form")
      .where("id", id)
      .where("tenant_id", tenantId)
      .update({ ...params, updated_at: new Date() })
      .returning<Form[]>("*")
      .runSafe();
    return toResponse(res);
  }

  /**
   * Updates the state of a single form.
   *
   * @param formId - The unique form identifier
   * @param tenantId - The tenant ID to enforce ownership
   * @param state - The new state for the form
   * @param trx - Optional database transaction
   */
  async updateState(
    formId: string,
    tenantId: string,
    state: FormState,
    trx?: Knex.Transaction
  ): Promise<void> {
    const db = this.db(trx);
    await db<Form>("form").where("id", formId).where("tenant_id", tenantId).update({ state });
  }

  /**
   * Updates the state of multiple forms by their IDs.
   *
   * @param formIds - Array of form IDs to update
   * @param tenantId - The tenant ID to enforce ownership
   * @param state - The new state for the forms
   * @param trx - Optional database transaction
   */
  async updateStateForIds(
    formIds: string[],
    tenantId: string,
    state: FormState,
    trx?: Knex.Transaction
  ): Promise<void> {
    if (formIds.length === 0) return;

    const db = this.db(trx);
    await db<Form>("form").whereIn("id", formIds).where("tenant_id", tenantId).update({ state });
  }
}

import { ok } from "@boost/error";
import { FormField, FormFieldInitializer, FormId } from "@boost/types";
import type { Knex } from "knex";
import { toResponse } from "../../helpers/toResponse";
import { CreateFormFieldParams, IFormFieldsDao, UpdateFormFieldParams } from "./types";

/**
 * Data Access Object for form field operations.
 * Provides methods to interact with the form_field table in the database.
 */
export class FormFieldsDao implements IFormFieldsDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  /**
   * Retrieves all form fields for a specific form.
   *
   * @param formId - The unique identifier of the form
   * @param trx - Optional database transaction
   * @returns Array of form fields belonging to the specified form
   */
  async getByFormId(formId: FormId, trx?: Knex.Transaction) {
    const db = this.db(trx);
    const res = await db("form_field")
      .select<FormField[]>("*")
      .where("form_id", formId)
      .orderBy("position", "asc")
      .runSafe();

    return toResponse(res);
  }
  /**
   * Updates a form field with the provided parameters.
   *
   * @param id - The unique identifier for the form field
   * @param params - The parameters to update
   * @param trx - Optional database transaction
   * @returns The updated form field, or undefined if not found
   */
  async update(
    id: string,
    params: UpdateFormFieldParams,
    trx?: Knex.Transaction
  ): Promise<FormField | undefined> {
    const db = this.db(trx);
    const [updated] = await db<FormField>("form_field")
      .where("id", id)
      .update(params)
      .returning("*");
    return updated;
  }

  /**
   * Creates a new form field in the database.
   *
   * @param params - The parameters for creating the form field
   * @param trx - Optional database transaction
   * @returns The created form field record
   */
  async create(params: CreateFormFieldParams, trx?: Knex.Transaction): Promise<FormField> {
    const db = this.db(trx);
    const [field] = await db<FormField>("form_field").insert(params).returning("*");
    return field;
  }

  /**
   * Upserts multiple form fields in the database.
   * Performs insert or update (on conflict) operations for the provided form fields.
   *
   * @param params - Array of parameters for upserting the form fields
   * @param trx - Optional database transaction
   * @returns Array of upserted form field records
   */
  async upsertMany(params: FormFieldInitializer[], trx?: Knex.Transaction) {
    if (params.length === 0) return toResponse(ok([]));

    const db = this.db(trx);
    const insertParams = params.map((p) => ({
      ...p,
      updated_at: db.fn.now(),
    }));
    const res = await db<FormField>("form_field")
      .insert(insertParams)
      .onConflict("id")
      .merge([
        "position",
        "type",
        "required",
        "question_key",
        "options",
        "label",
        "placeholder",
        "updated_at",
        "enable_other",
        "step",
        "min",
        "max",
        "accept",
        "locale",
      ])
      .returning<FormField[]>("*")
      .runSafe();
    return toResponse(res);
  }

  /**
   * Deletes multiple form fields by their IDs.
   *
   * @param ids - Array of form field IDs to delete
   * @param trx - Optional database transaction
   * @returns The number of deleted records
   */
  async deleteByIds(ids: string[], trx?: Knex.Transaction) {
    if (ids.length === 0) return toResponse(ok(0));

    const db = this.db(trx);
    const res = await db<FormField>("form_field").whereIn("id", ids).del().runSafe();
    return toResponse(res);
  }
}

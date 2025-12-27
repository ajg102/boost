import { Form, FormMutator, FormState, TenantId } from "@boost/types";
import type { Knex } from "knex";

export interface CreateFormParams {
  tenant_id: TenantId;
  slug: string;
  title: string;
  description: string | null;
  version: number;
  state: FormState;
  schema_json?: unknown;
  completion_message_markdown?: string | null;
}

export interface IFormDao {
  getByTenantId(tenantId: string | string[], trx?: Knex.Transaction): Promise<Form[]>;
  getByTenantIdAndSlug(tenantId: string, slug: string, trx?: Knex.Transaction): Promise<Form[]>;
  getByVersionId(
    tenantId: string,
    slug: string,
    versionId?: string,
    trx?: Knex.Transaction
  ): Promise<Form | undefined>;
  getById(id: string, trx?: Knex.Transaction): Promise<Form | undefined>;
  create(params: CreateFormParams, trx?: Knex.Transaction): Promise<Form[]>;
  update(
    id: string,
    tenantId: string,
    params: Omit<FormMutator, "id" | "version" | "tenant_id" | "created_at" | "updated_at">,
    trx?: Knex.Transaction
  ): Promise<Form[]>;
  updateState(
    formId: string,
    tenantId: string,
    state: FormState,
    trx?: Knex.Transaction
  ): Promise<void>;
  updateStateForIds(
    formIds: string[],
    tenantId: string,
    state: FormState,
    trx?: Knex.Transaction
  ): Promise<void>;
}

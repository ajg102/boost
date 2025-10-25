import { Form } from "@boost/types";
import type { Knex } from "knex";

export interface CreateFormParams {
  tenant_id: string;
  slug: string;
  title: string;
  description: string | null;
  version: number;
  state: "draft" | "published" | "archived";
  schema_json: unknown;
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
  create(params: CreateFormParams, trx?: Knex.Transaction): Promise<Form>;
}

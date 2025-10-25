import {
  Program,
  ProgramCurrent,
  ProgramVersionInitializer,
  ProgramVersionMutator,
} from "@boost/types";
import type { Knex } from "knex";

export interface IProgramDao {
  getByTenantId(tenantId: string | string[], trx?: Knex.Transaction): Promise<ProgramCurrent[]>;
  getByTenantAndSlug(
    tenantId: string,
    slug: string,
    trx?: Knex.Transaction
  ): Promise<ProgramCurrent | undefined>;
  create(params: ProgramVersionInitializer, trx?: Knex.Transaction): Promise<Program>;
  update(
    id: string,
    params: ProgramVersionMutator,
    trx?: Knex.Transaction
  ): Promise<Program | undefined>;
}

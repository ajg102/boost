import {
  Program,
  ProgramCurrent,
  ProgramVersion,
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
  getById(id: string, trx?: Knex.Transaction): Promise<ProgramVersion | undefined>;
  create(
    params: Omit<ProgramVersionInitializer, "program_id">,
    trx?: Knex.Transaction
  ): Promise<Program>;
  update(
    id: string,
    params: ProgramVersionMutator,
    trx?: Knex.Transaction
  ): Promise<Program | undefined>;
}

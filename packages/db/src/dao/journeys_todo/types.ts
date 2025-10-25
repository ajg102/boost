import { JourneysTodo } from "@boost/types";
import type { Knex } from "knex";

export interface IJourneysTodoDao {
  getBySessionId(
    sessionId: string,
    tenantId: string,
    trx?: Knex.Transaction
  ): Promise<JourneysTodo[]>;
  clearBySessionId(sessionId: string, trx?: Knex.Transaction): Promise<void>;
  insertMany(
    todos: (Omit<JourneysTodo, "id" | "created_at"> & { id?: string; created_at?: Date })[],
    trx?: Knex.Transaction
  ): Promise<void>;
}

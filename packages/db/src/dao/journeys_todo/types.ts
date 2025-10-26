import { JourneyTodo, JourneyTodoId } from "@boost/types";
import type { Knex } from "knex";

export interface IJourneysTodoDao {
  getBySessionId(
    sessionId: string,
    tenantId: string,
    trx?: Knex.Transaction
  ): Promise<JourneyTodo[]>;
  clearBySessionId(sessionId: string, trx?: Knex.Transaction): Promise<void>;
  insertMany(
    todos: (Omit<JourneyTodo, "id" | "created_at"> & { id?: JourneyTodoId; created_at?: Date })[],
    trx?: Knex.Transaction
  ): Promise<void>;
}

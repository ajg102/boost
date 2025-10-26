import { JourneyTodo, JourneyTodoId } from "@boost/types";
import type { Knex } from "knex";
import { IJourneysTodoDao } from "./types";

/**
 * Data Access Object for journeys todo operations.
 * Provides methods to interact with the journeys_todo table in the database.
 */
export class JourneysTodoDao implements IJourneysTodoDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  /**
   * Retrieves journey todos by session ID with tenant isolation.
   *
   * @param sessionId - The session ID to get todos for
   * @param tenantId - The tenant ID to ensure data isolation
   * @param trx - Optional database transaction
   * @returns Array of journey todos ordered by rank
   */
  async getBySessionId(
    sessionId: string,
    tenantId: string,
    trx?: Knex.Transaction
  ): Promise<JourneyTodo[]> {
    const db = this.db(trx);
    return db<JourneyTodo>("journeys_todo")
      .join("journeys_session", "journeys_todo.session_id", "journeys_session.id")
      .join("user_session", "journeys_session.user_session_id", "user_session.id")
      .where("journeys_todo.session_id", sessionId)
      .where("user_session.tenant_id", tenantId)
      .select("journeys_todo.*")
      .orderBy("journeys_todo.rank");
  }

  /**
   * Clears all todos for a session.
   *
   * @param sessionId - The session ID to clear todos for
   * @param trx - Optional database transaction
   */
  async clearBySessionId(sessionId: string, trx?: Knex.Transaction): Promise<void> {
    const db = this.db(trx);
    await db("journeys_todo").where({ session_id: sessionId }).del();
  }

  /**
   * Inserts multiple todos in a single operation.
   *
   * @param todos - Array of todo records to insert
   * @param trx - Optional database transaction
   */
  async insertMany(
    todos: (Omit<JourneyTodo, "id" | "created_at"> & { id?: JourneyTodoId; created_at?: Date })[],
    trx?: Knex.Transaction
  ): Promise<void> {
    const db = this.db(trx);
    if (todos.length > 0) {
      await db<JourneyTodo>("journeys_todo").insert(todos);
    }
  }
}

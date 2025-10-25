import { JourneysCheckpoint } from "@boost/types";
import type { Knex } from "knex";
import { IJourneysCheckpointDao } from "./types";

/**
 * Data Access Object for journeys checkpoint operations.
 * Provides methods to interact with the journeys_checkpoint table in the database.
 */
export class JourneysCheckpointDao implements IJourneysCheckpointDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  /**
   * Retrieves journey checkpoints by session ID with tenant isolation.
   *
   * @param sessionId - The session ID to get checkpoints for
   * @param tenantId - The tenant ID to ensure data isolation
   * @param trx - Optional database transaction
   * @returns Array of journey checkpoints ordered by created_at
   */
  async getBySessionId(
    sessionId: string,
    tenantId: string,
    trx?: Knex.Transaction
  ): Promise<JourneysCheckpoint[]> {
    const db = this.db(trx);
    return db<JourneysCheckpoint>("journeys_checkpoint")
      .join("journeys_session", "journeys_checkpoint.session_id", "journeys_session.id")
      .join("user_session", "journeys_session.user_session_id", "user_session.id")
      .where("journeys_checkpoint.session_id", sessionId)
      .where("user_session.tenant_id", tenantId)
      .select("journeys_checkpoint.*")
      .orderBy("journeys_checkpoint.created_at");
  }

  /**
   * Clears all checkpoints for a session.
   *
   * @param sessionId - The session ID to clear checkpoints for
   * @param trx - Optional database transaction
   */
  async clearBySessionId(sessionId: string, trx?: Knex.Transaction): Promise<void> {
    const db = this.db(trx);
    await db("journeys_checkpoint").where({ session_id: sessionId }).del();
  }

  /**
   * Inserts multiple checkpoints in a single operation.
   *
   * @param checkpoints - Array of checkpoint records to insert
   * @param trx - Optional database transaction
   */
  async insertMany(
    checkpoints: (Omit<JourneysCheckpoint, "id" | "created_at"> & {
      id?: string;
      created_at?: Date;
    })[],
    trx?: Knex.Transaction
  ): Promise<void> {
    const db = this.db(trx);
    if (checkpoints.length > 0) {
      await db<JourneysCheckpoint>("journeys_checkpoint").insert(checkpoints);
    }
  }
}

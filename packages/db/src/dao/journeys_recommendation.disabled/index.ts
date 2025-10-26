import type { JourneysRecommendation } from "@boost/types";
import type { Knex } from "knex";
import { selectCurrentProgramMetadata } from "../program/selectors";
import type { IJourneysRecommendationDao, JourneysRecommendationWithProgram } from "./types";

/**
 * Data Access Object for journeys recommendation operations.
 * Provides methods to interact with the journeys_recommendation table in the database.
 */
export class JourneysRecommendationDao implements IJourneysRecommendationDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  /**
   * Retrieves journey recommendations by session ID with program details and tenant isolation.
   *
   * @param sessionId - The session ID to get recommendations for
   * @param tenantId - The tenant ID to ensure data isolation
   * @param trx - Optional database transaction
   * @returns Array of journey recommendations with program details, ordered by rank
   */
  async getBySessionId(
    sessionId: string,
    tenantId: string,
    trx?: Knex.Transaction
  ): Promise<JourneysRecommendationWithProgram[]> {
    const db = this.db(trx);
    const results = await db("journeys_recommendation")
      .leftJoin("program", "journeys_recommendation.program_id", "program.id")
      .leftJoin({ current_metadata: "program_metadata" }, function () {
        this.on("current_metadata.program_version_id", "=", "program.current_version_id").andOnVal(
          "current_metadata.is_current",
          true
        );
      })
      .join("journeys_session", "journeys_recommendation.session_id", "journeys_session.id")
      .join("user_session", "journeys_session.user_session_id", "user_session.id")
      .where("journeys_recommendation.session_id", sessionId)
      .where("user_session.tenant_id", tenantId)
      .select(
        "journeys_recommendation.*",
        "program.name as program_name",
        "program.summary as program_summary",
        selectCurrentProgramMetadata(db)
      )
      .orderBy("journeys_recommendation.rank");

    // Transform the results to ensure non-null program fields
    return results.map((row: any) => ({
      ...row,
      program_name: row.program_name || "",
      program_summary: row.program_summary || "",
      program_metadata: row.program_metadata || {},
    }));
  }

  /**
   * Clears all recommendations for a session.
   *
   * @param sessionId - The session ID to clear recommendations for
   * @param trx - Optional database transaction
   */
  async clearBySessionId(sessionId: string, trx?: Knex.Transaction): Promise<void> {
    const db = this.db(trx);
    await db("journeys_recommendation").where({ session_id: sessionId }).del();
  }

  /**
   * Inserts multiple recommendations in a single operation.
   *
   * @param recommendations - Array of recommendation records to insert
   * @param trx - Optional database transaction
   */
  async insertMany(
    recommendations: (Omit<JourneysRecommendation, "id" | "created_at"> & {
      id?: string;
      created_at?: Date;
    })[],
    trx?: Knex.Transaction
  ): Promise<void> {
    const db = this.db(trx);
    if (recommendations.length > 0) {
      await db<JourneysRecommendation>("journeys_recommendation").insert(recommendations);
    }
  }
}

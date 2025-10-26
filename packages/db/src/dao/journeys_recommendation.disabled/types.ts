import type { JourneysRecommendation } from "@boost/types";
import type { Knex } from "knex";

export interface JourneysRecommendationWithProgram extends JourneysRecommendation {
  program_name: string;
  program_summary: string;
  program_metadata: Record<string, unknown>;
}

export interface IJourneysRecommendationDao {
  getBySessionId(
    sessionId: string,
    tenantId: string,
    trx?: Knex.Transaction
  ): Promise<JourneysRecommendationWithProgram[]>;
  clearBySessionId(sessionId: string, trx?: Knex.Transaction): Promise<void>;
  insertMany(
    recommendations: (Omit<JourneysRecommendation, "id" | "created_at"> & {
      id?: string;
      created_at?: Date;
    })[],
    trx?: Knex.Transaction
  ): Promise<void>;
}

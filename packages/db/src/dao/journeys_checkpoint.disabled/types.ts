import { JourneysCheckpoint } from "@boost/types";
import type { Knex } from "knex";

export interface IJourneysCheckpointDao {
  getBySessionId(
    sessionId: string,
    tenantId: string,
    trx?: Knex.Transaction
  ): Promise<JourneysCheckpoint[]>;
  clearBySessionId(sessionId: string, trx?: Knex.Transaction): Promise<void>;
  insertMany(
    checkpoints: (Omit<JourneysCheckpoint, "id" | "created_at"> & {
      id?: string;
      created_at?: Date;
    })[],
    trx?: Knex.Transaction
  ): Promise<void>;
}

import type { Knex } from "knex";
import composeTree from "./composeTree";
import { IDao } from "./types";

/** Transaction mode for database operations */
type TxMode = "read" | "write";

/**
 * Context options for database transactions.
 * Provides configuration for transaction isolation levels and timeouts.
 */
export interface CtxOpts {
  /** Database isolation level for the transaction */
  isolationLevel?: "read committed" | "repeatable read" | "serializable";
  /** Maximum time allowed for individual statements (optional guardrails) */
  statementTimeoutMs?: number;
  /** Maximum time to wait for locks */
  lockTimeoutMs?: number;
}

/**
 * Determines whether a Knex object is a transaction.
 *
 * @param k - The Knex instance or transaction to test
 * @returns `true` if `k` is a Knex transaction, `false` otherwise
 */
function isTransaction(k: Knex | Knex.Transaction): k is Knex.Transaction {
  return Boolean((k as any)?.isTransaction);
}

/**
 * Initializes the main DAO instance with all data access objects and transaction management.
 * This is the primary entry point for database operations in the application.
 *
 * @param db - Knex database connection instance or transaction
 * @returns Complete DAO interface with all data access methods and transaction support
 */
const initDao = (db: Knex | Knex.Transaction): IDao => {
  /**
   * Set the session-level current tenant identifier for the running transaction.
   *
   * Sets the PostgreSQL session configuration `app.current_tenant_id` to the provided `tenantId` for the current transaction. This must be invoked when the DAO is bound to a Knex transaction; it prevents tenant context from leaking across pooled connections.
   *
   * @param tenantId - Tenant identifier to set, or `null` to clear the tenant (stored as an empty string)
   * @throws Error if called when the DAO is not bound to a transaction
   */
  async function setTenant(tenantId: string | null) {
    if (!isTransaction(db)) {
      // Hard fail to prevent tenant leakage across pooled sessions.
      throw new Error(
        "dao.setTenant must be called inside a transaction. " +
          "Call initDao(trx) and then dao.setTenant(...)"
      );
    }
    // Safe: dies with the transaction; cannot leak across pooled connections.
    await (db as Knex.Transaction).raw(`select set_config('app.current_tenant_id', ?, true)`, [
      tenantId ?? "",
    ]);
  }

  /**
   * Execute a callback inside a new transaction and provide a DAO bound to that transaction.
   *
   * @param fn - Callback that receives the Knex transaction and a transaction-scoped DAO
   * @returns The value returned by `fn`
   */
  async function withTransaction<T>(fn: (trx: Knex.Transaction, dao: IDao) => Promise<T>) {
    return (db as Knex).transaction(async (trx) => {
      const txDao = initDao(trx) as IDao & { setTenant: (id: string | null) => Promise<void> };
      return fn(trx, txDao);
    });
  }

  const dao = composeTree(db);

  return {
    ...dao,
    withTransaction,
    setTenant,
  };
};

export default initDao;

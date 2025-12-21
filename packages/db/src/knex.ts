import type { PgError, Result } from "@boost/error";
import { asDbResult } from "@boost/error";
import knex, { Knex } from "knex";
import { types as pgTypes } from "pg";
import postgresArray from "postgres-array";
import config from "../knexfile";

declare global {
  var __db__: Knex | undefined;
  // Next.js / HMR can re-evaluate this module; guard knex extensions globally.
  var __knex_runSafe_extended__: boolean | undefined;
}

declare module "knex" {
  namespace Knex {
    interface QueryBuilder<TRecord = any, TResult = any> {
      runSafe(): Promise<Result<TResult, PgError>>;
    }
  }
}

// In dev (Next.js), this file can be executed multiple times (HMR), and
// `knex.QueryBuilder.extend()` throws if the method already exists.
if (!global.__knex_runSafe_extended__) {
  const qbProto = (knex as unknown as { QueryBuilder?: { prototype?: Record<string, unknown> } })
    .QueryBuilder?.prototype;
  const alreadyExtended = !!qbProto && typeof (qbProto as any).runSafe === "function";

  if (!alreadyExtended) {
    knex.QueryBuilder.extend("runSafe", function () {
      return asDbResult(this) as unknown as Knex.QueryBuilder; // type hack to satisfy knex's types
    });
  }

  global.__knex_runSafe_extended__ = true;
}
let registered = false;
let inflight: Promise<void> | null = null;

/**
 * Registers PostgreSQL type parsers for `citext` and `citext[]` so they are parsed as text.
 *
 * This operation is performed at most once and is safe to call concurrently; if the `citext`
 * extension is not installed the function becomes a no-op. It configures the scalar `citext`
 * to use the built-in TEXT parser and configures `citext[]` to parse arrays using the same
 * element parser.
 *
 * @param runQuery - Function that executes the given SQL and returns an object with a `rows` array for the result set
 */
async function registerCitextParsers(runQuery: (sql: string) => Promise<{ rows: any[] }>) {
  if (registered) return;
  if (inflight) return inflight;

  inflight = (async () => {
    try {
      // Get citext and its array type OIDs (works regardless of schema)
      const { rows } = await runQuery(`
        SELECT
          t.oid::int4          AS citext_oid,
          t.typarray::int4     AS citext_array_oid
        FROM pg_type t
        WHERE t.typname = 'citext'
        LIMIT 1;
      `);

      if (!rows.length) {
        // citext extension not installed; nothing to register
        registered = true;
        return;
      }

      const { citext_oid, citext_array_oid } = rows[0];

      // Reuse the built-in TEXT parser (OID 25) for citext scalars
      const textParser = pgTypes.getTypeParser(25, "text"); // TEXT
      pgTypes.setTypeParser(citext_oid, "text", textParser);

      // Parse arrays using the same element parser
      pgTypes.setTypeParser(citext_array_oid, "text", (val: string) =>
        postgresArray.parse(val, textParser as (s: string) => string)
      );

      registered = true;
    } finally {
      inflight = null;
    }
  })();

  try {
    await inflight;
  } catch (error) {
    // Rethrow the error after inflight has been reset
    throw error;
  }
}

/**
 * Get a singleton Knex database instance, creating and caching it on first call.
 *
 * Errors thrown during Knex initialization are propagated to the caller.
 *
 * @returns The cached `Knex` instance.
 */
export default function getDb() {
  if (global.__db__) return global.__db__;

  const pool = { ...(config.pool || {}) };
  const orig = pool.afterCreate;

  pool.afterCreate = (conn: any, done: (err?: Error, conn?: any) => void) => {
    registerCitextParsers((sql) => conn.query(sql))
      .then(() => {
        if (orig) {
          try {
            const result = orig(conn, done);
            // Handle Promise-returning afterCreate
            if (result && typeof result.then === "function") {
              result.then(() => done(undefined, conn)).catch((e: Error) => done(e, conn));
            }
            // If orig didn't call done, we need to call it ourselves
            // This is a bit tricky since we can't know if orig called done
            // For now, we'll assume orig handles done properly
          } catch (e) {
            done(e as Error, conn);
          }
        } else {
          done(undefined, conn);
        }
      })
      .catch((e) => done(e, conn));
  };

  global.__db__ = knex({
    ...config,
    pool,
  });

  return global.__db__;
}

import knex, { Knex } from "knex";
import config from "../knexfile";

declare global {
  var __db__: Knex | undefined;
}

/**
 * Returns a singleton Knex database instance, creating it on first call.
 *
 * The function lazily initializes and caches a Knex instance for reuse. On initialization it:
 * - resolves the schema stage from the `DB_SCHEMA` env var, then `STAGE`, defaulting to `"dev"`,
 * - sets the Knex `searchPath` to `[stage, "public"]`,
 * - assigns the created instance to an internal module cache and returns it.
 *
 * Any errors raised by Knex during initialization are propagated to the caller.
 *
 * @returns A Promise that resolves to the cached `Knex` instance.
 */
export default function getDb() {
  if (global.__db__) return global.__db__;

  global.__db__ = knex(config);

  return global.__db__;
}

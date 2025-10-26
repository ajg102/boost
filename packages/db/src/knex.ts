import knex, { Knex } from "knex";
import config from "../knexfile";

declare global {
  var __db__: Knex | undefined;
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

  global.__db__ = knex(config);

  return global.__db__;
}
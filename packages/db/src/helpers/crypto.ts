import { getDbConfig } from "@boost/config/db";
import type { Knex } from "knex";

export const encrypt = (db: Knex, value: string) => {
  const dbConfig = getDbConfig();
  if (!value) {
    throw new Error("Value cannot be undefined or empty for encryption");
  }
  if (!dbConfig.PG_PASSWORD) {
    throw new Error("PG_PASSWORD is not configured");
  }
  return db.raw("PGP_SYM_ENCRYPT(?, ?)", [value, dbConfig.PG_PASSWORD]);
};

export const decrypt = (db: Knex, columnName: string) => {
  const dbConfig = getDbConfig();
  if (!dbConfig.PG_PASSWORD) {
    throw new Error("PG_PASSWORD is not configured");
  }
  return db.raw(`PGP_SYM_DECRYPT(??::bytea, ?) as ??`, [
    columnName,
    dbConfig.PG_PASSWORD,
    columnName,
  ]);
};

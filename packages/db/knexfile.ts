import { getDbConfig } from "@boost/config/db";
import type { Knex } from "knex";
import path from "path";

const dbConfig = getDbConfig();

const config: Knex.Config = {
  client: "pg",
  connection: {
    host: dbConfig.PG_HOST,
    port: parseInt(dbConfig.PG_PORT),
    user: dbConfig.PG_USER,
    password: dbConfig.PG_PASSWORD,
    database: dbConfig.PG_DATABASE,
    ssl: dbConfig.APP_ENV === "local" ? false : { rejectUnauthorized: false },
  },
  pool: {
    min: 2,
    max: 10,
    acquireTimeoutMillis: 30000,
    createTimeoutMillis: 30000,
    destroyTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
    reapIntervalMillis: 1000,
    createRetryIntervalMillis: 200,
  },
  migrations: {
    directory: path.resolve(__dirname, "migrations"),
    tableName: "knex_migrations",
    schemaName: dbConfig.STAGE,
    extension: "ts",
    loadExtensions: [".ts", ".js"],
  },
  searchPath: [dbConfig.STAGE, "public"],
};

export default config;

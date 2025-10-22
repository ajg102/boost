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

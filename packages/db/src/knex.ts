import knex from "knex";
import knexConfig from "../knexfile";

// Create the main database connection
const db = knex(knexConfig);

export default db;

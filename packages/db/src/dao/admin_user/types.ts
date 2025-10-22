import type { Knex } from "knex";

export interface IAdminUserDao {
  getByEmail: (email: string, trx?: Knex.Transaction) => Promise<any>;
}

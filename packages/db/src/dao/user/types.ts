import { User } from "@boost/types";
import type { Knex } from "knex";

export interface IUserDao {
  getByEmail(email: string, trx?: Knex.Transaction): Promise<User | undefined>;
  getById(id: string, trx?: Knex.Transaction): Promise<User | undefined>;
  getByIds(ids: string[], trx?: Knex.Transaction): Promise<User[]>;
  create(userData: Partial<User>, trx?: Knex.Transaction): Promise<User>;
  update(id: string, userData: Partial<User>, trx?: Knex.Transaction): Promise<User | undefined>;
}

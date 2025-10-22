import type { Knex } from "knex";
import { IAdminUserDao } from "./types";

/**
 * Data Access Object for admin user operations.
 * Provides methods to interact with the admin_user table in the database.
 */
export class AdminUserDao implements IAdminUserDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  /**
   * Retrieves an admin user by email address.
   *
   * @param email - The email address of the admin user
   * @param trx - Optional database transaction
   * @returns The admin user if found, undefined otherwise
   */
  async getByEmail(email: string, trx?: Knex.Transaction): Promise<any> {
    const db = this.db(trx);
    const adminUser = await db("admin_user").where("email", email).first();
    return adminUser;
  }
}

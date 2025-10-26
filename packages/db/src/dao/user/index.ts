import { User } from "@boost/types";
import type { Knex } from "knex";
import { IUserDao } from "./types";

/**
 * Data Access Object for user operations.
 * Provides methods to interact with the user table in the database.
 */
export class UserDao implements IUserDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  /**
   * Retrieves a user by email address.
   *
   * @param email - The email address of the user
   * @param trx - Optional database transaction
   * @returns The user if found, undefined otherwise
   */
  async getByEmail(email: string, trx?: Knex.Transaction): Promise<User | undefined> {
    const db = this.db(trx);
    return db<User>("user").where("email", email).first();
  }

  /**
   * Retrieves a user by their unique identifier.
   *
   * @param id - The unique identifier for the user
   * @param trx - Optional database transaction
   * @returns The user if found, undefined otherwise
   */
  async getById(id: string, trx?: Knex.Transaction): Promise<User | undefined> {
    const db = this.db(trx);
    return db<User>("user").where("id", id).first();
  }

  /**
   * Creates a new user in the database.
   *
   * @param userData - Partial user data to create
   * @param trx - Optional database transaction
   * @returns The created user record
   */
  async create(userData: Partial<User>, trx?: Knex.Transaction): Promise<User> {
    const db = this.db(trx);
    const [user] = await db<User>("user").insert(userData).returning("*");
    return user;
  }

  /**
   * Updates a user with the provided partial data.
   *
   * @param id - The unique identifier for the user to update
   * @param userData - Partial user data to update
   * @param trx - Optional database transaction
   * @returns The updated user record, or undefined if not found
   */

  async update(
    id: string,
    userData: Partial<User>,
    trx?: Knex.Transaction
  ): Promise<User | undefined> {
    const db = this.db(trx);
    const [user] = await db<User>("user").where("id", id).update(userData).returning("*");
    return user;
  }
}

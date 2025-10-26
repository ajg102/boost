import { SESSION_TTL_SECONDS, TOUCH_THROTTLE_SECONDS } from "@/services/session/constants";
import { sha256 } from "@/services/session/crypto";
import { UserSession } from "@boost/types";
import type { Knex } from "knex";
import {
  CreateUserSessionParams,
  CreateUserSessionWithTokenParams,
  IUserSessionDao,
  UpdateUserSessionParams,
} from "./types";

/**
 * Data Access Object for user session operations.
 * Provides methods to interact with the user_session table in the database.
 */
export class UserSessionDao implements IUserSessionDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  /**
   * Retrieves a user session by its unique identifier.
   *
   * @param id - The unique identifier for the user session
   * @param trx - Optional database transaction
   * @returns The user session if found, undefined otherwise
   */
  async getById(id: string, trx?: Knex.Transaction): Promise<UserSession | undefined> {
    const db = this.db(trx);
    return db<UserSession>("user_session").where("id", id).first();
  }

  /**
   * Retrieves a user session by its unique identifier, only if it hasn't expired.
   *
   * @param id - The unique identifier for the user session
   * @param trx - Optional database transaction
   * @returns The user session if found and not expired, undefined otherwise
   */
  async getByIdWithExpiryCheck(
    id: string,
    trx?: Knex.Transaction
  ): Promise<UserSession | undefined> {
    const db = this.db(trx);
    return db<UserSession>("user_session")
      .where("id", id)
      .andWhere("expires_at", ">", db.fn.now())
      .first();
  }

  /**
   * Retrieves a user session by its session token.
   * Only returns sessions that have not expired.
   *
   * @param token - The hashed session token
   * @param trx - Optional database transaction
   * @returns The user session if found and not expired, undefined otherwise
   */
  async getByToken(token: Buffer, trx?: Knex.Transaction): Promise<UserSession | undefined> {
    const db = this.db(trx);
    return db<UserSession>("user_session")
      .where("session_token", token)
      .andWhere("expires_at", ">", db.fn.now())
      .first();
  }

  /**
   * Retrieves all user sessions for a specific user.
   *
   * @param userId - The user ID to get sessions for
   * @param trx - Optional database transaction
   * @returns Array of user sessions for the specified user
   */
  async getByUserId(userId: string, trx?: Knex.Transaction): Promise<UserSession[]> {
    const db = this.db(trx);
    return db<UserSession>("user_session").where("user_id", userId).orderBy("last_seen_at", "desc");
  }

  /**
   * Retrieves all user sessions for a specific tenant.
   *
   * @param tenantId - The tenant ID to get sessions for
   * @param trx - Optional database transaction
   * @returns Array of user sessions for the specified tenant
   */
  async getByTenantId(tenantId: string, trx?: Knex.Transaction): Promise<UserSession[]> {
    const db = this.db(trx);
    return db<UserSession>("user_session")
      .where("tenant_id", tenantId)
      .orderBy("last_seen_at", "desc");
  }

  /**
   * Creates a new user session in the database.
   *
   * @param params - Parameters for creating the user session
   * @param trx - Optional database transaction
   * @returns The created user session record
   */
  async create(params: CreateUserSessionParams, trx?: Knex.Transaction): Promise<UserSession> {
    const db = this.db(trx);
    const [session] = await db<UserSession>("user_session").insert(params).returning("*");
    return session;
  }

  /**
   * Creates a new user session with a raw token (hashes it automatically).
   * This is a convenience method that matches the original createSession function.
   *
   * @param params - Parameters for creating the user session with raw token
   * @param trx - Optional database transaction
   * @returns The created user session record
   */
  async createWithToken(
    params: CreateUserSessionWithTokenParams,
    trx?: Knex.Transaction
  ): Promise<UserSession> {
    const db = this.db(trx);
    const sessionParams: CreateUserSessionParams = {
      user_id: params.user_id ?? null,
      session_token: sha256(params.token),
      tenant_id: params.tenant_id,
      anonymous: !params.user_id,
      attrs_json: params.attrs_json ?? {},
      ip: params.ip ?? undefined,
      user_agent: params.user_agent ?? undefined,
      expires_at: new Date(Date.now() + SESSION_TTL_SECONDS * 1000),
    };

    const [session] = await db<UserSession>("user_session").insert(sessionParams).returning("*");
    return session;
  }

  /**
   * Updates a user session with the provided parameters.
   *
   * @param id - The unique identifier for the user session
   * @param params - The parameters to update
   * @param trx - Optional database transaction
   * @returns The updated user session record, or undefined if not found
   */
  async update(
    id: string,
    params: UpdateUserSessionParams,
    trx?: Knex.Transaction
  ): Promise<UserSession | undefined> {
    const db = this.db(trx);
    const [updated] = await db<UserSession>("user_session")
      .where("id", id)
      .update(params)
      .returning("*");
    return updated;
  }

  /**
   * Deletes a user session by its unique identifier.
   *
   * @param id - The unique identifier for the user session
   * @param trx - Optional database transaction
   * @returns The number of deleted records
   */
  async delete(id: string, trx?: Knex.Transaction): Promise<number> {
    const db = this.db(trx);
    return db<UserSession>("user_session").where("id", id).del();
  }

  /**
   * Updates a session's last seen time and extends its expiry, with throttling.
   * Only updates if enough time has passed since the last update to prevent excessive writes.
   *
   * @param id - The unique identifier for the user session
   * @param lastSeenISO - ISO string of the last seen time
   * @param trx - Optional database transaction
   */
  async touchSession(id: string, lastSeenISO: string, trx?: Knex.Transaction): Promise<void> {
    const db = this.db(trx);
    const lastSeen = Date.parse(lastSeenISO);
    const now = Date.now();

    if (now - lastSeen < TOUCH_THROTTLE_SECONDS * 1000) return;

    await db("user_session")
      .where({ id })
      .update({
        last_seen_at: db.fn.now(),
        expires_at: new Date(Date.now() + SESSION_TTL_SECONDS * 1000),
      });
  }

  /**
   * Immediately expires a user session by setting its expiry time to now.
   *
   * @param id - The unique identifier for the user session
   * @param trx - Optional database transaction
   */
  async endSession(id: string, trx?: Knex.Transaction): Promise<void> {
    const db = this.db(trx);
    await db("user_session").where({ id }).update({
      expires_at: db.fn.now(), // immediately invalid
    });
  }

  /**
   * Deletes all expired user sessions.
   * This method should be called periodically to maintain data hygiene.
   *
   * @param trx - Optional database transaction
   * @returns The number of expired sessions that were removed
   */
  async deleteExpired(trx?: Knex.Transaction): Promise<number> {
    const db = this.db(trx);
    return db<UserSession>("user_session").where("expires_at", "<", db.fn.now()).del();
  }
}

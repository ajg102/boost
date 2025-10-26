import { MagicToken } from "@boost/types";
import crypto from "crypto";
import type { Knex } from "knex";
import {
  CreateMagicTokenParams,
  IMagicTokenDao,
  MagicTokenPurpose,
  ValidateMagicTokenParams,
} from "./types";

/**
 * Data Access Object for magic token operations.
 * Provides methods to create, validate, and manage magic tokens for authentication and verification.
 */
export class MagicTokenDao implements IMagicTokenDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  /**
   * Creates a new magic token in the database.
   * Automatically invalidates any existing active tokens for the same email/purpose combination.
   * Generates a cryptographically secure random token and stores its hash in the database.
   *
   * @param params - The parameters for creating the magic token
   * @param trx - Optional database transaction
   * @returns Object containing the raw token (for email) and the stored magic token record
   */
  async createMagicToken(
    params: CreateMagicTokenParams,
    trx?: Knex.Transaction
  ): Promise<{ token: string; magicToken: MagicToken }> {
    const db = this.db(trx);
    const isTransaction = db.isTransaction || Boolean(trx);
    if (!isTransaction) {
      return await db.transaction(async (trx) => {
        return await this.createMagicToken(params, trx);
      });
    }

    // Generate a cryptographically secure random token
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest();

    // Clean up any existing active tokens for this email/purpose combination
    await db("magic_token")
      .where("email", params.email)
      .where("purpose", params.purpose)
      .whereNull("consumed_at")
      .update({ consumed_at: new Date() });

    const [magicToken] = await db("magic_token")
      .insert({
        email: params.email,
        user_id: params.userId,
        session_id: params.sessionId,
        purpose: params.purpose,
        token_hash: tokenHash,
        expires_at: params.expiresAt,
        issued_ip: params.issuedIp,
        issued_user_agent: params.issuedUserAgent,
        consumed_at: null,
      })
      .returning("*");

    return { token: rawToken, magicToken };
  }

  /**
   * Validates a magic token without consuming it.
   * Checks if the token exists, is not consumed, and has not expired.
   *
   * @param params - The parameters for validating the magic token
   * @param trx - Optional database transaction
   * @returns The magic token record if valid and unexpired, null otherwise
   */
  async validateMagicToken(
    params: ValidateMagicTokenParams,
    trx?: Knex.Transaction
  ): Promise<MagicToken | null> {
    const db = this.db(trx);

    const tokenHash = crypto.createHash("sha256").update(params.token).digest();

    const magicToken = await db("magic_token")
      .where("email", params.email)
      .where("purpose", params.purpose)
      .where("token_hash", tokenHash)
      .whereNull("consumed_at")
      .where("expires_at", ">", new Date())
      .first();

    return magicToken || null;
  }

  /**
   * Validates a magic token by token only (without requiring email upfront).
   * Checks if the token exists, is not consumed, and has not expired.
   * This method is useful when the email is stored server-side in the token.
   *
   * @param token - The raw token to validate
   * @param purpose - The purpose of the token
   * @param trx - Optional database transaction
   * @returns The magic token record if valid and unexpired, null otherwise
   */
  async validateMagicTokenByTokenOnly(
    token: string,
    purpose: MagicTokenPurpose,
    trx?: Knex.Transaction
  ): Promise<MagicToken | null> {
    const db = this.db(trx);

    const tokenHash = crypto.createHash("sha256").update(token).digest();

    const magicToken = await db("magic_token")
      .where("purpose", purpose)
      .where("token_hash", tokenHash)
      .whereNull("consumed_at")
      .where("expires_at", ">", new Date())
      .first();

    return magicToken || null;
  }

  /**
   * Validates a magic token and marks it as consumed in a single atomic operation.
   * This is the recommended method for token validation as it prevents replay attacks.
   *
   * @param params - Parameters containing the token, email, and purpose used to locate the active token
   * @param trx - Optional database transaction
   * @returns The updated magic token record with consumed_at set, or null if no valid token was found
   */
  async validateAndConsumeMagicToken(
    params: ValidateMagicTokenParams,
    trx?: Knex.Transaction
  ): Promise<MagicToken | null> {
    const db = this.db(trx);

    const tokenHash = crypto.createHash("sha256").update(params.token).digest();

    const [magicToken] = await db("magic_token")
      .where("email", params.email)
      .where("purpose", params.purpose)
      .where("token_hash", tokenHash)
      .whereNull("consumed_at")
      .where("expires_at", ">", new Date())
      .update({ consumed_at: new Date() })
      .returning("*");

    return magicToken || null;
  }

  /**
   * Validates a magic token by token only and marks it as consumed in a single atomic operation.
   * This is useful when the email is stored server-side in the token.
   *
   * @param token - The raw token to validate and consume
   * @param purpose - The purpose of the token
   * @param trx - Optional database transaction
   * @returns The updated magic token record with consumed_at set, or null if no valid token was found
   */
  async validateAndConsumeMagicTokenByTokenOnly(
    token: string,
    purpose: MagicTokenPurpose,
    trx?: Knex.Transaction
  ): Promise<MagicToken | null> {
    const db = this.db(trx);

    const tokenHash = crypto.createHash("sha256").update(token).digest();

    const [magicToken] = await db("magic_token")
      .where("purpose", purpose)
      .where("token_hash", tokenHash)
      .whereNull("consumed_at")
      .where("expires_at", ">", new Date())
      .update({ consumed_at: new Date() })
      .returning("*");

    return magicToken || null;
  }

  /**
   * Removes expired magic tokens from the database to maintain data hygiene.
   * This method should be called periodically to prevent the database from growing indefinitely.
   *
   * @param olderThan - Optional cutoff date for cleanup (defaults to current time)
   * @param trx - Optional database transaction
   * @returns The number of expired tokens that were removed
   */
  async cleanupExpiredMagicTokens(olderThan?: Date, trx?: Knex.Transaction): Promise<number> {
    const db = this.db(trx);

    const cutoffDate = olderThan || new Date();

    const deletedCount = await db("magic_token").where("expires_at", "<", cutoffDate).del();

    return deletedCount;
  }

  /**
   * Retrieves all active (unconsumed and unexpired) magic tokens for debugging or administrative purposes.
   * Returns tokens ordered by creation date (newest first).
   *
   * @param email - Email address to search for
   * @param purpose - Purpose of the token (signin or verify)
   * @param trx - Optional database transaction
   * @returns Array of active magic token records matching the provided criteria
   */
  async getActiveMagicTokens(
    email: string,
    purpose: MagicTokenPurpose,
    trx?: Knex.Transaction
  ): Promise<MagicToken[]> {
    const db = this.db(trx);

    return db("magic_token")
      .where("email", email)
      .where("purpose", purpose)
      .whereNull("consumed_at")
      .where("expires_at", ">", new Date())
      .orderBy("created_at", "desc");
  }
}

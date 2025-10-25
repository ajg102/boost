import { MagicToken } from "@boost/types";
import type { Knex } from "knex";

export type MagicTokenPurpose = "signin" | "verify" | "reset_password";
export interface CreateMagicTokenParams {
  email: string;
  purpose: MagicTokenPurpose;
  userId?: string | null;
  sessionId?: string | null;
  expiresAt: Date;
  issuedIp: string;
  issuedUserAgent: string;
}

export interface ValidateMagicTokenParams {
  token: string;
  email: string;
  purpose: MagicTokenPurpose;
}

export interface IMagicTokenDao {
  createMagicToken(
    params: CreateMagicTokenParams,
    trx?: Knex.Transaction
  ): Promise<{ token: string; magicToken: MagicToken }>;
  validateMagicToken(
    params: ValidateMagicTokenParams,
    trx?: Knex.Transaction
  ): Promise<MagicToken | null>;
  validateMagicTokenByTokenOnly(
    token: string,
    purpose: MagicTokenPurpose,
    trx?: Knex.Transaction
  ): Promise<MagicToken | null>;
  validateAndConsumeMagicToken(
    params: ValidateMagicTokenParams,
    trx?: Knex.Transaction
  ): Promise<MagicToken | null>;
  validateAndConsumeMagicTokenByTokenOnly(
    token: string,
    purpose: MagicTokenPurpose,
    trx?: Knex.Transaction
  ): Promise<MagicToken | null>;
  cleanupExpiredMagicTokens(olderThan?: Date, trx?: Knex.Transaction): Promise<number>;
  getActiveMagicTokens(
    email: string,
    purpose: MagicTokenPurpose,
    trx?: Knex.Transaction
  ): Promise<MagicToken[]>;
}

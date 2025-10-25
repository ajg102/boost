import { UserSession } from "@boost/types";
import type { Knex } from "knex";

export interface CreateUserSessionParams {
  user_id?: string | null;
  session_token: Buffer;
  tenant_id: string;
  anonymous: boolean;
  attrs_json?: Record<string, unknown>;
  ip?: string;
  user_agent?: string;
  expires_at: Date;
}

export interface CreateUserSessionWithTokenParams {
  user_id?: string | null;
  token: string; // raw opaque token for cookie
  tenant_id: string;
  attrs_json?: Record<string, unknown>;
  ip?: string;
  user_agent?: string;
}

export interface UpdateUserSessionParams {
  last_seen_at?: Date;
  attrs_json?: Record<string, unknown>;
  expires_at?: Date;
  user_id?: string | null;
  anonymous?: boolean;
}

export interface IUserSessionDao {
  getById(id: string, trx?: Knex.Transaction): Promise<UserSession | undefined>;
  getByIdWithExpiryCheck(id: string, trx?: Knex.Transaction): Promise<UserSession | undefined>;
  getByToken(token: Buffer, trx?: Knex.Transaction): Promise<UserSession | undefined>;
  getByUserId(userId: string, trx?: Knex.Transaction): Promise<UserSession[]>;
  getByTenantId(tenantId: string, trx?: Knex.Transaction): Promise<UserSession[]>;
  create(params: CreateUserSessionParams, trx?: Knex.Transaction): Promise<UserSession>;
  createWithToken(
    params: CreateUserSessionWithTokenParams,
    trx?: Knex.Transaction
  ): Promise<UserSession>;
  update(
    id: string,
    params: UpdateUserSessionParams,
    trx?: Knex.Transaction
  ): Promise<UserSession | undefined>;
  touchSession(id: string, lastSeenISO: string, trx?: Knex.Transaction): Promise<void>;
  endSession(id: string, trx?: Knex.Transaction): Promise<void>;
  delete(id: string, trx?: Knex.Transaction): Promise<number>;
  deleteExpired(trx?: Knex.Transaction): Promise<number>;
}

import { appEnvSchema } from "@boost/config/web";
import { logger } from "@boost/logger";
import { UserMutator } from "@boost/types";
import type { Knex } from "knex";
import { cleanCloudFrontData, extractCloudFrontHeaders } from "lib/cloudfront-headers";
import type { Adapter, AdapterAccount, AdapterSession, AdapterUser } from "next-auth/adapters";
import { decode } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import { v4 } from "uuid";

const mapUserRow = (row: any): AdapterUser => ({
  id: row.id,
  name: row.name ?? null,
  email: row.email ?? null,
  emailVerified: row.email_verified ?? null,
  image: row.image ?? null,
  isAnonymous: row.is_anonymous ?? false,
  isAdmin: Boolean(row.isAdmin),
});

const mapSessionRow = (row: any): AdapterSession => ({
  id: row.id,
  sessionToken: row.session_token,
  userId: row.user_id,
  expires: row.expires,
  lastSeenAt: row.last_seen_at ?? new Date(),
});

const toUserInsert = (u: Partial<AdapterUser>) => {
  const result: any = {};

  // Only include fields that are actually provided (not undefined)
  if (u.name) result.name = u.name ?? null;
  if (u.email) result.email = u.email ?? null;
  if (u.emailVerified) result.email_verified = u.emailVerified ?? null;
  if (u.image) result.image = u.image ?? null;
  return result;
};

const toAccountInsert = (a: AdapterAccount) => ({
  user_id: a.userId,
  type: a.type,
  provider: a.provider,
  provider_account_id: a.providerAccountId,
  refresh_token: a.refresh_token ?? null,
  access_token: a.access_token ?? null,
  expires_at: a.expires_at ?? null,
  token_type: a.token_type ?? null,
  scope: a.scope ?? null,
  id_token: a.id_token ?? null,
  session_state: a.session_state ?? null,
});

/**
 * Extracts request data (IP, user agent, CloudFront headers) when request is available
 */
const extractRequestData = (request: NextRequest | undefined) => {
  if (!request) {
    return {
      ip_address: null,
      user_agent: null,
      attrs_json: {},
    };
  }

  const cloudFrontData = extractCloudFrontHeaders(request);
  const cleanedCloudFrontData = cleanCloudFrontData(cloudFrontData);

  return {
    ip_address:
      request.headers.get("x-forwarded-for") ??
      request.headers.get("x-real-ip") ??
      request.headers.get("cf-connecting-ip") ??
      null,
    user_agent: request.headers.get("user-agent") ?? null,
    attrs_json: {
      cloudfront: cleanedCloudFrontData,
    },
  };
};

const CustomAdapter = (request: NextRequest | undefined, knex: Knex): Adapter => {
  return {
    // USERS
    async createUser(data) {
      const [row] = await knex("user").insert(toUserInsert(data)).returning("*");
      return mapUserRow(row);
    },
    async getUser(id) {
      const row = await knex("user").where({ id }).first();
      return row ? mapUserRow(row) : null;
    },
    async getUserByEmail(email) {
      const row = await knex("user").whereRaw(`email = ?`, [email]).first();
      return row ? mapUserRow(row) : null;
    },
    async updateUser(data) {
      const { id, ...rest } = data;
      const updateData: UserMutator = toUserInsert(rest);
      if (data.emailVerified) {
        updateData.is_anonymous = false;
      }

      const [row] = await knex("user").where({ id }).update(updateData).returning("*");
      return mapUserRow(row);
    },
    async deleteUser(id) {
      await knex("user").where({ id }).delete();
    },

    // ACCOUNTS
    async linkAccount(account) {
      await knex("account")
        .insert(toAccountInsert(account))
        .onConflict(["provider", "provider_account_id"])
        .ignore()
        .returning("*");
      // Return the AdapterAccount shape (Auth.js doesn’t strictly need the DB row back)
      return account;
    },
    async unlinkAccount({ provider, providerAccountId }) {
      await knex("account").where({ provider, provider_account_id: providerAccountId }).delete();
    },
    async getUserByAccount({ provider, providerAccountId }) {
      const acc = await knex("account")
        .where({ provider, provider_account_id: providerAccountId })
        .first();
      if (!acc) return null;
      const user = await knex("user").where({ id: acc.user_id }).first();
      return user ? mapUserRow(user) : null;
    },

    // SESSIONS (DB strategy)
    async createSession({ expires, sessionToken, userId }) {
      const requestData = extractRequestData(request);
      logger.info({ where: "createSession", requestData });
      const [row] = await knex("session")
        .insert({
          session_token: sessionToken,
          user_id: userId,
          expires: expires,
          last_seen_at: new Date(),
          id: v4(),
          ip_address: requestData.ip_address,
          user_agent: requestData.user_agent,
          attrs_json: requestData.attrs_json,
        })
        .returning("*");

      return mapSessionRow(row);
    },
    async getSessionAndUser(sessionToken) {
      if (!sessionToken) return null;
      let s = await knex("session").where({ session_token: sessionToken }).first();
      // Extract request data for session creation
      const requestData = extractRequestData(request);
      if (!s) {
        try {
          const decodedToken = await decode<{ sub: string; exp: number }>({
            token: sessionToken,
            secret: appEnvSchema.AUTH_SECRET,
            salt: "auth_session",
          });

          // Validate decodedToken and ensure sub is present and exp is in the future
          if (
            !decodedToken ||
            !decodedToken.sub ||
            !decodedToken.exp ||
            decodedToken.exp <= Math.floor(Date.now() / 1000)
          ) {
            return null;
          }

          // Check that user exists to avoid FK errors
          const userExists = await knex("user").where({ id: decodedToken.sub }).first();
          if (!userExists) {
            return null;
          }

          // Insert with conflict handling to avoid race conditions
          [s] = await knex("session")
            .insert({
              session_token: sessionToken,
              user_id: decodedToken.sub,
              expires: new Date(decodedToken.exp * 1000),
              last_seen_at: knex.fn.now(),
              attrs_json: requestData.attrs_json,
              ip_address: requestData.ip_address,
              user_agent: requestData.user_agent,
            })
            .onConflict("session_token")
            .merge({
              last_seen_at: knex.fn.now(),
              expires: new Date(decodedToken.exp * 1000),
              ip_address: requestData.ip_address,
              user_agent: requestData.user_agent,
              attrs_json: requestData.attrs_json,
            })
            .returning("*");
        } catch (error) {
          // Log and handle all DB/decoding errors
          console.error("Error in getSessionAndUser:", error);
          return null;
        }
      }

      if (!s.ip_address && request) {
        s.ip_address = requestData.ip_address;
        s.user_agent = requestData.user_agent;
        s.attrs_json = requestData.attrs_json;
        await knex("session").where({ id: s.id }).update({
          ip_address: requestData.ip_address,
          user_agent: requestData.user_agent,
          attrs_json: requestData.attrs_json,
        });
      }

      const u = await knex("user")
        .leftJoin("admin_user", "user.id", "admin_user.user_id")
        .where("user.id", s.user_id)
        .first("user.*", "admin_user.id as isAdmin");

      if (!u) return null;
      return { session: mapSessionRow(s), user: mapUserRow(u) };
    },
    async updateSession(data) {
      const [row] = await knex("session")
        .where({ session_token: data.sessionToken })
        .update({ expires: data.expires, last_seen_at: knex.fn.now() }, "*");
      return row ? mapSessionRow(row) : null;
    },
    async deleteSession(sessionToken) {
      await knex("session").where({ session_token: sessionToken }).delete();
    },

    // VERIFICATION TOKENS (email/magic link)
    async createVerificationToken(v) {
      const [row] = await knex("verification_token")
        .insert({ identifier: v.identifier, token: v.token, expires: v.expires })
        .returning("*");
      return { identifier: row.identifier, token: row.token, expires: row.expires };
    },
    async useVerificationToken({ identifier, token }) {
      const row = await knex("verification_token")
        .where({ identifier, token })
        .andWhere("expires", ">", new Date())
        .first();
      if (!row) return null;
      await knex("verification_token").where({ identifier, token }).delete();
      return { identifier: row.identifier, token: row.token, expires: row.expires };
    },
  };
};

export default CustomAdapter;

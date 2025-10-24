import { appEnvSchema } from "@boost/config/web";
import { knex } from "@boost/db";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Resend from "next-auth/providers/resend";
import { NextRequest } from "next/server";
import CustomAdapter from "services/auth/adapter";

const MAX_AGE = 60 * 60 * 24 * 365; // 1 year
const TOUCH_THROTTLE_SECONDS = 600;

export const { handlers, signIn, signOut, auth } = NextAuth((request: NextRequest | undefined) => {
  const adapter = CustomAdapter(request, knex);
  return {
    adapter,
    trustHost: true,
    providers: [
      Resend({
        id: "resend",
        name: "Resend",
        from: "noreply@getboost.tech",
        apiKey: appEnvSchema.RESEND_API_KEY,
      }),
      Credentials({
        id: "anonymous",
        name: "Anonymous",
        credentials: { anonId: { type: "text" } },
        authorize: async ({ anonId }) => {
          if (!anonId) return null;

          // Use a transaction and unique constraint to avoid dupes on races
          return await knex.transaction(async (trx) => {
            const existingAcc = await trx("account")
              .where({ provider: "anonymous", provider_account_id: anonId })
              .forUpdate()
              .first();

            if (existingAcc) {
              const user = await trx("user").where({ id: existingAcc.user_id }).first();
              return user ? ({ id: user.id } as any) : null;
            }

            const [user] = await trx("user").insert({ is_anonymous: true }).returning("*");

            await trx("account")
              .insert({
                user_id: user.id,
                type: "credentials",
                provider: "anonymous",
                provider_account_id: anonId,
              })
              .onConflict(["provider", "provider_account_id"])
              .ignore();

            return { id: user.id } as any;
          });
        },
      }),
    ],
    session: {
      strategy: "database",
      maxAge: MAX_AGE,
    },
    cookies: {
      sessionToken: {
        name: "auth_session",
      },
    },
    callbacks: {
      session: async ({ session, user }) => {
        session.user.id = user.id;
        if (!session.lastSeenAt) {
          session.lastSeenAt = new Date();
        }
        if (Date.now() - session.lastSeenAt.getTime() < TOUCH_THROTTLE_SECONDS * 1000) {
          return session;
        }
        await knex("session")
          .where({ session_token: session.sessionToken })
          .update({ last_seen_at: knex.fn.now() });

        return session;
      },
      signIn: async ({ user }) => {
        await knex("user").where({ id: user.id }).update({ last_login_at: knex.fn.now() });
        return true;
      },
    },
    events: {
      async linkAccount({ user, account }) {
        if (account.provider !== "anonymous" && user.isAnonymous) {
          await knex("user")
            .where("id", user.id)
            .update({ is_anonymous: false, updated_at: new Date() });
        }
      },
      async signIn({ user }) {
        await knex("user").where({ id: user.id }).update({ last_login_at: knex.fn.now() });
      },
    },
    pages: {
      signIn: "/auth/bootstrap",
    },
  };
});

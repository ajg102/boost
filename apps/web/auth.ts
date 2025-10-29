import { appEnvSchema } from "@boost/config/web";
import { knex } from "@boost/db";
import bcrypt from "bcryptjs";
import { APEX_HOSTS } from "lib/host";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Resend from "next-auth/providers/resend";
import { NextRequest } from "next/server";
import CustomAdapter from "services/auth/adapter";
import { sendVerificationRequest } from "services/auth/sendSignInEmail";
import { z } from "zod";

const MAX_AGE = 60 * 60 * 24 * 365; // 1 year
const TOUCH_THROTTLE_SECONDS = 600;
const DEV_COOKIE_DOMAIN = ".lvh.me";
const PROD_COOKIE_DOMAIN = `.${appEnvSchema.NEXT_PUBLIC_APEX_DOMAIN}`;
const isLocal = appEnvSchema.APP_ENV === "local";

const loginSchema = z.object({
  email: z.email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const { handlers, signIn, signOut, auth } = NextAuth((request: NextRequest | undefined) => {
  const db = knex();
  const adapter = CustomAdapter(request, db);

  const domain = appEnvSchema.APP_ENV === "local" ? DEV_COOKIE_DOMAIN : PROD_COOKIE_DOMAIN;

  return {
    adapter,
    trustHost: true,
    providers: [
      Resend({
        id: "resend",
        name: "Resend",
        from: "noreply@getboost.tech",
        apiKey: appEnvSchema.RESEND_API_KEY,
        sendVerificationRequest: sendVerificationRequest,
      }),
      Credentials({
        id: "anonymous",
        name: "Anonymous",
        credentials: { anonId: { type: "text" } },
        authorize: async ({ anonId }) => {
          if (!anonId) return null;

          // Use a transaction and unique constraint to avoid dupes on races
          return await db.transaction(async (trx) => {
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
      Credentials({
        id: "admin",
        name: "Admin",
        credentials: { email: { type: "text" }, password: { type: "text" } },
        authorize: async (credentials) => {
          const { email, password } = loginSchema.parse(credentials);

          return db.transaction(async (trx) => {
            const admin = await trx("admin_user")
              .join("user", "admin_user.user_id", "user.id")
              .where({ email })
              .first("admin_user.*");
            if (!admin) throw new CredentialsSignin();

            const isPasswordValid = bcrypt.compareSync(password, admin.password_hash);
            if (!isPasswordValid) throw new CredentialsSignin();

            const user = await trx("user").where({ id: admin.user_id }).first();

            const existingAcc = await trx("account")
              .where({ provider: "admin", provider_account_id: admin.id })
              .forUpdate()
              .first();

            if (existingAcc) {
              return user;
            }

            await trx("account")
              .insert({
                user_id: user.id,
                type: "credentials",
                provider: "admin",
                provider_account_id: admin.id,
              })
              .onConflict(["provider", "provider_account_id"])
              .ignore();

            return user;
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
        options: {
          domain,
          path: "/",
          sameSite: "lax",
          httpOnly: true,
          secure: !isLocal,
        },
      },
      callbackUrl: {
        name: "auth_callback",
        options: {
          domain,
          path: "/",
          sameSite: "lax",
          httpOnly: true,
          secure: !isLocal,
        },
      },
    },
    callbacks: {
      session: async ({ session, user }) => {
        session.user.id = user.id;
        session.user.isAdmin = user.isAdmin ?? false;
        if (!session.lastSeenAt) {
          session.lastSeenAt = new Date();
        }
        if (Date.now() - session.lastSeenAt.getTime() < TOUCH_THROTTLE_SECONDS * 1000) {
          return session;
        }
        await db("session")
          .where({ session_token: session.sessionToken })
          .update({ last_seen_at: db.fn.now() });

        return session;
      },
      signIn: async ({ user }) => {
        await db("user").where({ id: user.id }).update({ last_login_at: db.fn.now() });
        return true;
      },
      async redirect({ url, baseUrl }) {
        // The `url` parameter contains the `redirectTo` value passed to signIn()
        // It's typically already an absolute URL when passed from BootstrapAuth
        console.log("redirect callback - url:", url, "baseUrl:", baseUrl);

        try {
          // Parse the URL - will work for both absolute and relative URLs
          const currentOrigin =
            baseUrl ||
            `${isLocal ? "http" : "https"}://${
              request?.headers.get("x-forwarded-host") ||
              request?.headers.get("host") ||
              appEnvSchema.NEXT_PUBLIC_APEX_DOMAIN
            }`;
          const target = new URL(url, currentOrigin);
          const targetHost = target.host.toLowerCase();

          // Validate that the target host matches one of our apex domains or is a subdomain
          for (const apex of APEX_HOSTS) {
            if (targetHost === apex || targetHost.endsWith(`.${apex}`)) {
              // Safe to redirect - return the URL as-is
              return target.toString();
            }
          }

          // If not a valid domain, fall back to baseUrl or current origin
          return baseUrl || currentOrigin;
        } catch {
          // If URL parsing fails, fall back to baseUrl or current origin
          const fallbackOrigin =
            baseUrl ||
            `${isLocal ? "http" : "https"}://${
              request?.headers.get("x-forwarded-host") ||
              request?.headers.get("host") ||
              appEnvSchema.NEXT_PUBLIC_APEX_DOMAIN
            }`;
          return fallbackOrigin;
        }
      },
    },
    events: {
      async linkAccount({ user, account }) {
        if (account.provider !== "anonymous" && user.isAnonymous) {
          // When linking a non-anonymous account, we need to ensure the user has an email
          // The account linking should provide the email from the OAuth provider
          const currentUser = await db("user").where("id", user.id).first();
          if (currentUser && currentUser.email) {
            await db("user")
              .where("id", user.id)
              .update({ is_anonymous: false, updated_at: new Date() });
          } else {
            // This shouldn't happen in normal flow, but log it for debugging
            console.warn(
              "Attempting to link non-anonymous account to user without email:",
              user.id
            );
          }
        }
      },
      // async signIn({ user }) {
      //   await db("user").where({ id: user.id }).update({ last_login_at: db.fn.now() });
      // },
    },
    pages: {
      signIn: "/auth/bootstrap",
      error: "/auth/error",
      verifyRequest: "/auth/verify-request",
    },
  };
});

"use server";

import { appEnvSchema } from "@boost/config/web";
import { knex } from "@boost/db";
import { signIn } from "auth";
import { safeAction } from "models/error";
import { redirect } from "next/navigation";

/**
 * Starts a sign-in flow that sends an authentication email to the specified address and uses an absolute redirect URL.
 *
 * Builds an absolute redirect URL from environment settings and the optional `redirectTo` path, then initiates sign-in via the configured email provider.
 *
 * @param data - Object containing sign-in inputs
 * @param data.email - Recipient email address for the authentication message
 * @param data.redirectTo - Optional path to redirect to after authentication; defaults to `/`
 * @returns The value returned by the `safeAction` wrapper
 */
export async function signInWithEmail(data: { email: string; redirectTo?: string }) {
  return safeAction(
    async () => {
      const { email, redirectTo = "/" } = data;
      const db = knex();
      const user = await db("user").where("email", email).andWhere("is_anonymous", false).first();
      if (!user) {
        return redirect("/auth/create-account");
      }
      const baseUrl = appEnvSchema.NEXT_PUBLIC_APEX_DOMAIN;
      const port = appEnvSchema.APP_ENV === "local" ? ":3000" : "";
      const protocol = appEnvSchema.APP_ENV === "local" ? "http" : "https";
      const absoluteRedirectTo = `${protocol}://${baseUrl}${port}${redirectTo}`;
      await signIn("resend", { email, redirectTo: absoluteRedirectTo });
    },
    {
      params: data,
      metricName: "action.auth.signIn",
    }
  );
}

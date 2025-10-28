"use server";

import { appEnvSchema } from "@boost/config/web";
import { signIn } from "auth";
import { safeAction } from "models/error";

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
  return safeAction(async () => {
    const { email, redirectTo = "/" } = data;
    const baseUrl = appEnvSchema.NEXT_PUBLIC_APEX_DOMAIN;
    const port = appEnvSchema.APP_ENV === "local" ? ":3000" : "";
    const protocol = appEnvSchema.APP_ENV === "local" ? "http" : "https";
    const absoluteRedirectTo = `${protocol}://${baseUrl}${port}${redirectTo}`;
    await signIn("resend", { email, redirectTo: absoluteRedirectTo });
  });
}
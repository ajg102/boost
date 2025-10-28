"use server";

import { appEnvSchema } from "@boost/config/web";
import { signIn } from "auth";
import { safeAction } from "models/error";

/**
 * Initiates an admin sign-in using the provided email and password.
 *
 * @param data - An object containing `email` and `password` credentials for the admin account
 * @returns The result value produced by the action wrapper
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

"use server";

import { signIn } from "auth";
import { safeAction } from "models/error";

/**
 * Initiates an admin sign-in using the provided email and password.
 *
 * @param data - An object containing `email` and `password` credentials for the admin account
 * @returns The result value produced by the action wrapper
 */
export async function loginAdmin(data: { email: string; password: string }) {
  return safeAction(async () => {
    // zod validation handled by next-auth
    await signIn("admin", { ...data, redirectTo: "/admin" });
  });
}
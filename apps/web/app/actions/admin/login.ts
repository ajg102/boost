"use server";

import { auth, signIn, signOut } from "auth";
import { safeAction } from "models/error";

/**
 * Initiates an admin sign-in using the provided email and password.
 *
 * @param data - An object containing `email` and `password` credentials for the admin account
 * @returns The result value produced by the action wrapper
 */
export async function loginAdmin(data: { email: string; password: string }) {
  const session = await auth();
  return safeAction(
    async () => {
      // zod validation handled by next-auth
      await signOut({ redirect: false });
      await signIn("admin", { ...data, redirectTo: "/admin" });
    },
    {
      params: {
        email: data.email,
      },
      metricName: "action.admin.login",
      session,
    }
  );
}

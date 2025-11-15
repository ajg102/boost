"use server";

import { auth, signIn, signOut } from "auth";
import { safeAction } from "models/error";

/**
 * Start an admin sign-in flow with the provided admin credentials.
 *
 * @param data - Admin credentials containing `email` and `password` used to authenticate the admin provider
 * @returns The value returned by the action wrapper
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
"use server";

import { signIn } from "auth";
import { safeAction } from "models/error";

export async function loginAdmin(data: { email: string; password: string }) {
  return safeAction(async () => {
    // zod validation handled by next-auth
    await signIn("admin", { ...data, redirectTo: "/admin" });
  });
}

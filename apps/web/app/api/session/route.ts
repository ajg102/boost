import { signIn } from "auth";
import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { ANON_COOKIE_MAX_AGE_SECONDS, ANONYMOUS_COOKIE_NAME } from "lib/auth/session";

export async function POST(_req: NextRequest) {
  const jar = await cookies();
  let anonId = jar.get(ANONYMOUS_COOKIE_NAME)?.value;

  if (!anonId) {
    anonId = randomUUID();
    jar.set(ANONYMOUS_COOKIE_NAME, anonId, {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: ANON_COOKIE_MAX_AGE_SECONDS,
    });
  }

  await signIn("anonymous", { anonId, redirect: false });

  const res = NextResponse.json({ ok: true });
  res.headers.set("Cache-Control", "no-store");
  return res;
}

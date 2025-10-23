const SECURE_SESSION_COOKIE = "__Secure-authjs.session-token";
const SESSION_COOKIE = "authjs.session-token";

export const SESSION_COOKIE_NAMES = [SECURE_SESSION_COOKIE, SESSION_COOKIE] as const;

export const ANONYMOUS_COOKIE_NAME = "boost_anonymous_id";

export const ANON_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

type ProtocolSource = {
  nextUrl: {
    protocol: string;
  };
};

export function resolveSessionCookieName(req: ProtocolSource) {
  const https = req.nextUrl.protocol === "https:";
  return https ? SECURE_SESSION_COOKIE : SESSION_COOKIE;
}

export function sessionCookieOptions(req: ProtocolSource) {
  const https = req.nextUrl.protocol === "https:";
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: https,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}


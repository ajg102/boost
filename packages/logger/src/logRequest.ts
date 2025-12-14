import type { NextRequest } from "next/server";

export function logRequest(req: NextRequest) {
  const id = req.headers.get("x-cf-debug-id") || "n/a";
  const method = req.method;
  const url = req.url;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const auth = req.headers.has("authorization");
  console.log(JSON.stringify({ where: "api", id, method, url, host, hasAuth: auth }));
}

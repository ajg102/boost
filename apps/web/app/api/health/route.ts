/**
 * Health-check GET handler that always returns "OK".
 *
 * The `_request` parameter is accepted to match the handler signature but is not used.
 *
 * @param _request - Incoming request (unused)
 * @returns Response with status 200 and body "OK"
 */
export async function GET(_request: Request) {
  return new Response("OK");
}

export async function HEAD() {
  return new Response(null, { status: 200, headers: { "cache-control": "no-store" } });
}

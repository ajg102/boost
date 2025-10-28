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

/**
 * Responds to a health-check HEAD request with a 200 status and no body.
 *
 * @returns A `Response` with status `200` and header `cache-control: no-store`
 */
export async function HEAD() {
  return new Response(null, { status: 200, headers: { "cache-control": "no-store" } });
}
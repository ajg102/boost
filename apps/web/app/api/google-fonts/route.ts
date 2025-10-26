import { appEnvSchema } from "@boost/config/web";
import type { PaginatedFontsResponse } from "lib/fonts";
import { FALLBACK_FONTS } from "lib/fonts";
import { NextRequest, NextResponse } from "next/server";
import { fetchGoogleFonts } from "services/google-fonts/fetchGoogleFonts";

/**
 * GET handler for returning a paginated list of Google Fonts with optional search and category filters.
 *
 * Supports query parameters:
 * - `q` (string): case-insensitive substring search against font family names (defaults to empty).
 * - `category` (string): filter by exact category name; `"all"` or omitted disables category filtering.
 * - `limit` (number): maximum number of fonts to return (1–100, default 50).
 * - `offset` (number): zero-based index to start pagination from (>= 0, default 0).
 *
 * Attempts to fetch the fonts via a cached Google Fonts fetch; if that fails, falls back to an internal list (FALLBACK_FONTS).
 * Returns a JSON response with a PaginatedFontsResponse containing `fonts`, `total`, `offset`, `limit`, and `hasMore`.
 * On unexpected errors returns a 500 JSON response with an error message.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.toLowerCase() || "";
    const category = searchParams.get("category")?.toLowerCase();
    const rawLimit = Number.parseInt(searchParams.get("limit") ?? "", 10);
    const rawOffset = Number.parseInt(searchParams.get("offset") ?? "", 10);
    const limit = Math.min(Math.max(Number.isFinite(rawLimit) ? rawLimit : 50, 1), 100);
    const offset = Math.max(Number.isFinite(rawOffset) ? rawOffset : 0, 0);

    let googleFonts = FALLBACK_FONTS;

    try {
      googleFonts = await fetchGoogleFonts(appEnvSchema.GOOGLE_FONTS_API_KEY);
    } catch (error) {
      console.error("Error fetching Google Fonts:", error);
      console.log("Using fallback fonts");
    }

    // Filter fonts based on search query and category
    let filteredFonts = googleFonts;

    if (query) {
      filteredFonts = filteredFonts.filter((font) => font.family.toLowerCase().includes(query));
    }

    if (category && category !== "all") {
      filteredFonts = filteredFonts.filter((font) => font.category === category);
    }

    const paginatedFonts = filteredFonts.slice(offset, offset + limit);

    const response: PaginatedFontsResponse = {
      fonts: paginatedFonts,
      total: filteredFonts.length,
      offset,
      limit,
      hasMore: offset + limit < filteredFonts.length,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error in Google Fonts API:", error);
    return NextResponse.json({ error: "Failed to fetch fonts" }, { status: 500 });
  }
}

/**
 * Handle HEAD requests by returning an empty OK response with caching disabled.
 *
 * @returns A Response with HTTP status 200, no body, and a `Cache-Control` header set to `no-store`.
 */
export async function HEAD() {
  return new Response(null, { status: 200, headers: { "cache-control": "no-store" } });
}
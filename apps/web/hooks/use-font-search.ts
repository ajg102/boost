"use client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { PaginatedFontsResponse, type FontCategory } from "lib/fonts";

export type FilterFontCategory = "all" | FontCategory;

interface UseFontSearchParams {
  query: string;
  category?: FilterFontCategory;
  limit?: number;
  enabled?: boolean;
}

/**
 * Search Google Fonts with pagination and optional category filtering.
 *
 * Builds query parameters and fetches matching fonts from `/api/google-fonts`; results are paginated and cached for 24 hours.
 *
 * @param query - Search query string.
 * @param category - Font category to filter by; use `"all"` to disable category filtering. Defaults to `"all"`.
 * @param limit - Number of items to fetch per page. Defaults to `20`.
 * @param enabled - When false, disables the query. Defaults to `true`.
 * @returns The infinite-query result containing pages of `PaginatedFontsResponse`, where each page includes `offset`, `limit`, `hasMore`, and the fetched items.
 * @throws Error if the network response is not OK.
 */
export function useFontSearch({
  query,
  category = "all",
  limit = 20,
  enabled = true,
}: UseFontSearchParams) {
  return useInfiniteQuery({
    queryKey: ["fonts", query, category],
    queryFn: async ({ pageParam }) => {
      const offset = pageParam || 0;
      const searchParams = new URLSearchParams({
        q: query,
        limit: limit.toString(),
        offset: offset.toString(),
      });

      if (category && category !== "all") {
        searchParams.append("category", category);
      }

      const response = await fetch(`/api/google-fonts?${searchParams}`);

      if (!response.ok) {
        throw new Error("Failed to fetch fonts");
      }

      return response.json() as Promise<PaginatedFontsResponse>;
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      return lastPage.hasMore ? lastPage.offset + lastPage.limit : undefined;
    },
    staleTime: 1000 * 60 * 60 * 24, // 1 day
    enabled,
  });
}
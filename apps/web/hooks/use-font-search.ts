"use client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { PaginatedFontsResponse, type FontCategory } from "types/fonts";

export type FilterFontCategory = "all" | FontCategory;

interface UseFontSearchParams {
  query: string;
  category?: FilterFontCategory;
  limit?: number;
  enabled?: boolean;
}

/**
 * Hook to perform a paginated search of Google Fonts with optional category filtering.
 *
 * Builds query parameters (q, limit, offset, and category when not "all") and fetches
 * from `/api/google-fonts`. Results are cached for 24 hours and fetched incrementally
 * using React Query's infinite query mechanism.
 *
 * @param query - Search query string.
 * @param category - Font category to filter by; use `"all"` to disable category filtering. Defaults to `"all"`.
 * @param limit - Number of items to fetch per page. Defaults to `20`.
 * @param enabled - When false, the query is disabled. Defaults to `true`.
 * @returns The value returned by `useInfiniteQuery` for `PaginatedFontsResponse`. The next page offset is computed as `lastPage.offset + lastPage.limit` when `lastPage.hasMore` is true.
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

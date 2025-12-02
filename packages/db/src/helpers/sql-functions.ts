/**
 * Helper functions for creating SQL functions in migrations
 */

/**
 * Creates the jsonb_from_dotted function that converts a dotted key path
 * (e.g., "a.b.c") and a value into a nested JSONB object (e.g., {"a": {"b": {"c": value}}})
 */
export function createJsonbFromDottedFunction(): string {
  return `
    CREATE OR REPLACE FUNCTION public.jsonb_from_dotted(dotted_key text, val jsonb)
    RETURNS jsonb
    LANGUAGE sql
    IMMUTABLE
    AS $$
    WITH RECURSIVE parts AS (
      SELECT string_to_array(trim(dotted_key), '.') AS arr
    ),
    rec AS (
      -- n = number of parts; start with the leaf value
      SELECT coalesce(array_length(arr,1), 0) AS n, arr, val AS acc, 0 AS i
      FROM parts
      UNION ALL
      -- wrap acc with the next key from the right (arr[n - i])
      SELECT n, arr, jsonb_build_object(arr[n - i], acc), i + 1
      FROM rec
      WHERE i < n
    )
    -- if n=0 (null/empty key) return {}, otherwise the fully wrapped acc
    SELECT CASE WHEN n = 0 THEN '{}'::jsonb ELSE acc END
    FROM rec
    ORDER BY i DESC
    LIMIT 1;
    $$;
  `;
}

/**
 * Creates the jsonb_deep_merge function that deeply merges two JSONB objects,
 * recursively merging nested objects instead of overwriting them.
 */
export function createJsonbDeepMergeFunction(): string {
  return `
    CREATE OR REPLACE FUNCTION public.jsonb_deep_merge(a jsonb, b jsonb)
    RETURNS jsonb
    LANGUAGE sql
    IMMUTABLE
    AS $$
    SELECT
      CASE
        WHEN a IS NULL THEN b
        WHEN b IS NULL THEN a
        WHEN jsonb_typeof(a) <> 'object' OR jsonb_typeof(b) <> 'object' THEN b
        ELSE (
          SELECT jsonb_object_agg(
                   coalesce(ka.key, kb.key),
                   CASE
                     WHEN ka.value IS NULL THEN kb.value
                     WHEN kb.value IS NULL THEN ka.value
                     WHEN jsonb_typeof(ka.value) = 'object' AND jsonb_typeof(kb.value) = 'object'
                       THEN public.jsonb_deep_merge(ka.value, kb.value)
                     ELSE kb.value
                   END
                 )
          FROM jsonb_each(a) ka
          FULL JOIN jsonb_each(b) kb USING (key)
        )
      END
    $$;
  `;
}

/**
 * Creates the jsonb_deep_merge_agg aggregate function that aggregates
 * multiple JSONB objects by deeply merging them.
 */
export function createJsonbDeepMergeAggregate(): string {
  return `
    DROP AGGREGATE IF EXISTS public.jsonb_deep_merge_agg(jsonb);
    CREATE AGGREGATE public.jsonb_deep_merge_agg(jsonb) (
      SFUNC    = public.jsonb_deep_merge,
      STYPE    = jsonb,
      INITCOND = '{}'
    );
  `;
}

/**
 * Drops all JSONB helper functions and aggregates
 */
export function dropJsonbHelperFunctions(): string {
  return `
    DROP AGGREGATE IF EXISTS public.jsonb_deep_merge_agg(jsonb);
    DROP FUNCTION IF EXISTS public.jsonb_deep_merge(jsonb, jsonb);
    DROP FUNCTION IF EXISTS public.jsonb_from_dotted(text, jsonb);
  `;
}

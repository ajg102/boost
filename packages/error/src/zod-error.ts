import type { ZodError } from "zod";

/**
 * Detects whether a value is a ZodError-like object.
 *
 * Checks that the value is a non-null object with an `issues` property that is an array.
 *
 * @returns `true` if the value is a ZodError-like object, `false` otherwise.
 */
export function isZodError(e: unknown): e is ZodError {
  return !!e && typeof e === "object" && "issues" in (e as any) && Array.isArray((e as any).issues);
}

/**
 * Normalize a ZodError into a client-friendly array of issue objects.
 *
 * Each returned object contains:
 * - `path` — dot-delimited path string (joins array entries with dots),
 * - `message` — the original Zod issue message,
 * - `code` — the Zod issue code.
 *
 * @param err - The ZodError whose `issues` will be normalized.
 * @returns An array of normalized issue objects with `path`, `message`, and `code`.
 */
export function zodIssues(err: ZodError): Array<{ path: string; message: string; code: string }> {
  return err.issues.map((i) => ({
    path: i.path.join("."),
    message: i.message,
    code: i.code,
  }));
}
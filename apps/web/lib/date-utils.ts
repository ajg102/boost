/**
 * Utility functions for converting date strings (YYYY-MM-DD format) to Date objects.
 * These helpers ensure timezone-safe conversion by using UTC dates.
 */

/**
 * Converts a date string in YYYY-MM-DD format to a Date object at midnight UTC.
 * Handles null and undefined values appropriately.
 *
 * @param dateStr - Date string in YYYY-MM-DD format, or null/undefined
 * @returns Date object at midnight UTC, or null/undefined based on input
 */
export function dateStringToDate(dateStr: string | null | undefined): Date | null | undefined {
  if (!dateStr) return dateStr === null ? null : undefined;
  // Parse YYYY-MM-DD and create Date at midnight UTC
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

/**
 * Converts a date string in YYYY-MM-DD format to a Date object at midnight UTC.
 * Always returns undefined for null or undefined inputs (never returns null).
 *
 * @param dateStr - Date string in YYYY-MM-DD format, or null/undefined
 * @returns Date object at midnight UTC, or undefined
 */
export function dateStringToDateOptional(dateStr: string | null | undefined): Date | undefined {
  if (!dateStr) return undefined;
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

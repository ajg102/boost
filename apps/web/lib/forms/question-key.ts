import slugify from "slugify";

/**
 * Question keys are slugs used for stable analytics + integrations.
 *
 * We intentionally support two formatting modes:
 * - typing: preserves trailing separators so users can hit Space naturally while composing
 * - canonical: trims and removes edge dashes so we never persist a trailing "-"
 */

// Allows temporary trailing dashes while typing (e.g. "my-key-")
export const QUESTION_KEY_TYPING_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*-?$/;

// Canonical persisted format (no leading/trailing dash)
export const QUESTION_KEY_CANONICAL_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Removes leading and trailing hyphen characters from a string.
 *
 * @param value - The input string to clean
 * @returns The input with leading and trailing `-` characters removed
 */
function stripEdgeDashes(value: string) {
  return value.replace(/^-+|-+$/g, "");
}

/**
 * Format a question key for the user's in-progress typing.
 *
 * Preserves a trailing separator to reflect typing state and ensures no leading dashes remain.
 *
 * @param raw - The raw input string being typed
 * @returns The formatted key: lowercase, hyphen-separated, with no leading dashes; may end with a trailing `-` to reflect typing
 */
export function formatQuestionKeyForTyping(raw: string) {
  const s = slugify(raw ?? "", {
    lower: true,
    replacement: "-",
    strict: true,
    trim: false,
  });
  // Prevent leading separators from sticking around (commonly from leading spaces)
  return s.replace(/^-+/, "");
}

/**
 * Produce a canonical, persisted question key from an arbitrary input string.
 *
 * @param raw - The input string to normalize into a question key
 * @returns The cleaned question key: lowercase, hyphen-separated alphanumeric segments with no leading or trailing dashes
 */
export function formatQuestionKeyCanonical(raw: string) {
  const s = slugify(raw ?? "", {
    lower: true,
    replacement: "-",
    strict: true,
    trim: true,
  });
  return stripEdgeDashes(s);
}
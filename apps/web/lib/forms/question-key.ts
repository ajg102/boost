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

function stripEdgeDashes(value: string) {
  return value.replace(/^-+|-+$/g, "");
}

/**
 * Format a question key while a user is typing.
 *
 * - Does NOT trim so a trailing space becomes a trailing "-"
 * - Still enforces slug rules (lowercase, "-" replacement, strict)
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
 * Canonical, persisted formatting for a question key.
 *
 * - Trims whitespace
 * - Removes leading/trailing "-"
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

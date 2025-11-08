import { FormField as DbFormField } from "@boost/types";

export type FormFieldWithKey = DbFormField & { question_key?: string | null };

/**
 * Converts a slug into a human-friendly title.
 *
 * @param slug - The slug string to convert (e.g., "my_slug-example")
 * @returns The title with dashes and underscores replaced by spaces, consecutive whitespace collapsed, and the first character capitalized
 */
export function slugToTitle(slug: string) {
  return slug
    .replaceAll("-", " ")
    .replaceAll("_", " ")
    .replace(/\s+/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());
}

/**
 * Produce a lowercase identifier-safe string by removing invalid characters and replacing whitespace with underscores.
 *
 * @param key - The input string to sanitize
 * @returns The sanitized key: lowercase, composed only of letters a–z, digits 0–9, underscores, hyphens, with surrounding whitespace trimmed and internal whitespace collapsed to single underscores
 */
export function sanitizeKey(key: string) {
  return key
    .toLowerCase()
    .replace(/[^a-z0-9_\-\s]/g, "")
    .trim()
    .replace(/\s+/g, "_");
}

/**
 * Creates a slugified key suitable for use as an identifier from a human-readable label.
 *
 * @param label - The input label to convert into a key
 * @returns The sanitized key derived from `label`, lowercased with invalid characters removed and whitespace replaced by underscores
 */
export function slugifyKey(label: string) {
  return sanitizeKey(label);
}

/**
 * Generate a unique question key derived from a base string that does not collide with existing keys.
 *
 * @param existing - Array of form fields whose `question_key` values must be avoided
 * @param base - The base label or key to sanitize and use as the starting key
 * @returns A sanitized key string unique among `existing` (appends `_1`, `_2`, ... if needed)
 */
export function uniqueQuestionKey(existing: FormFieldWithKey[], base: string) {
  const existingKeys = new Set((existing || []).map((q) => (q.question_key || "").toString()));
  let key = sanitizeKey(base);
  let i = 1;
  while (existingKeys.has(key)) {
    key = `${sanitizeKey(base)}_${i++}`;
  }
  return key;
}

/**
 * Determines whether changes between two form-field sets constitute a breaking change.
 *
 * Evaluates differences that would break existing data or integrations: a new field (any new field changes the schema), a removed field, a changed question identity, a changed field type, a changed required flag, or changed selectable options.
 *
 * @param original - The previously saved set of form fields (each may include `question_key` or `id`)
 * @param current - The current/edited set of form fields to compare against `original`
 * @returns `true` if any change is considered breaking, `false` otherwise.
 */
export function isBreakingChange(original: FormFieldWithKey[], current: FormFieldWithKey[]) {
  const byKey = new Map<string, FormFieldWithKey>();
  for (const q of original) {
    const k = (q.question_key || q.id).toString();
    byKey.set(k, q);
  }

  const currentKeys = new Set<string>();
  for (const q of current) {
    const k = (q.question_key || q.id).toString();
    currentKeys.add(k);
    const prev = byKey.get(k);
    if (!prev) {
      // Any new field is considered breaking as it changes the form schema
      return true;
    }
    // Check if the ID has changed - this indicates a question was deleted and replaced
    if (prev.id !== q.id) return true;
    if (String(prev.type) !== String(q.type)) return true;
    if (Boolean(prev.required) !== Boolean(q.required)) return true;
    const prevOptions = (prev.options || []) as unknown as string[];
    const currOptions = (q.options || []) as unknown as string[];
    if (!arrayShallowEqual(prevOptions, currOptions)) return true;
  }

  for (const q of original) {
    const k = (q.question_key || q.id).toString();
    if (!currentKeys.has(k)) return true;
  }

  return false;
}

/**
 * Checks whether two string arrays contain the same elements in the same order.
 *
 * @param a - The first array to compare
 * @param b - The second array to compare
 * @returns `true` if both arrays have the same length and each element at every index is equal, `false` otherwise.
 */
export function arrayShallowEqual(a: string[], b: string[]) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/**
 * Prepare a form field for persistence by normalizing its shape and nullable fields.
 *
 * @param q - The form field to convert into a save-ready representation
 * @returns An object containing `id`, `type`, `label`, `placeholder` (or `null`), `required` (boolean),
 * `options` (or `null`), and `question_key` (or `null`) suitable for saving
 */
export function baseToSaveQuestion(q: FormFieldWithKey) {
  return {
    id: q.id,
    type: q.type as any,
    label: q.label,
    placeholder: (q.placeholder ?? null) as any,
    required: !!q.required,
    options: ((q.options as any) ?? null) as any,
    question_key: q.question_key ?? null,
  };
}

/**
 * Prepare a draft form field for saving by normalizing values and ensuring a question_key.
 *
 * @param q - Draft form field; if `question_key` is missing it will be generated from `label`.
 * @returns An object containing `id`, `type`, `label`, `placeholder` (or `null`), `required` (boolean), `options` (or `null`), `question_key`, and `position`.
 */
export function draftToSaveQuestion(q: FormFieldWithKey) {
  return {
    id: q.id,
    type: q.type as any,
    label: q.label,
    placeholder: (q.placeholder ?? null) as any,
    required: !!q.required,
    options: ((q.options as any) ?? null) as any,
    question_key: q.question_key ?? slugifyKey(q.label),
    position: q.position, // Include position from frontend
  };
}

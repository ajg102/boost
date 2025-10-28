// Tenant-pref PII scrubber: removes URLs, emails, and phone-like strings from any JSON-ish value.

type PiiPrefs = {
  strip_urls?: boolean;
  strip_emails?: boolean;
  strip_phones?: boolean;
};

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

const URL_RE = /\b(?:(?:https?:\/\/|www\.)[^\s<>()"'`]+)\b/g;

/**
 * Redacts sequences in a string that resemble phone numbers.
 *
 * @param text - The input string to scrub for phone-like digit sequences.
 * @returns The input string with phone-like digit sequences replaced by "[redacted-phone]".
 */
function scrubPhones(text: string): string {
  // Replace digit sequences that look like phone numbers (10+ digits total after stripping separators)
  // Avoids killing ordinary numbers <10 digits.
  return text.replace(/(?:(?:\+?\d{1,3}[\s().-]*)?(?:\d[\s().-]*){10,})/g, "[redacted-phone]");
}

/**
 * Scrub personally identifiable information from a plain text string according to preferences.
 *
 * @param text - The input string to be scanned and redacted
 * @param prefs - Preferences that enable which PII types to remove (emails, URLs, phones)
 * @returns The input text with matched emails replaced by "[redacted-email]", URLs replaced by "[redacted-url]", and phone-like digit sequences replaced by "[redacted-phone]" as enabled in `prefs`
 */
export function scrubText(text: string, prefs: PiiPrefs): string {
  let t = text;
  if (prefs?.strip_emails) t = t.replace(EMAIL_RE, "[redacted-email]");
  if (prefs?.strip_urls) t = t.replace(URL_RE, "[redacted-url]");
  if (prefs?.strip_phones) t = scrubPhones(t);
  return t;
}

/**
 * Recursively redacts personally identifiable information from JSON-like values according to the given preferences.
 *
 * @param value - Any value to scrub. Strings are sanitized, arrays are mapped and plain objects are traversed recursively; Date, RegExp, non-plain objects, and primitive wrapper instances are returned unchanged.
 * @param prefs - Preference flags controlling which types of PII to remove (`strip_emails`, `strip_urls`, `strip_phones`).
 * @returns The input value with PII redacted per `prefs`. Arrays and plain objects are returned as new scrubbed copies; other values are returned unchanged.
 */
export function scrubJson<T>(value: T, prefs: PiiPrefs): T {
  if (value == null) return value;
  if (typeof value === "string") return scrubText(value, prefs) as unknown as T;
  if (Array.isArray(value)) return value.map((v) => scrubJson(v, prefs)) as unknown as T;
  if (typeof value === "object") {
    // Return unchanged for Date objects
    if (value instanceof Date) return value;

    // Return unchanged for RegExp objects
    if (value instanceof RegExp) return value;

    // Return unchanged for non-plain objects (e.g., class instances)
    if (Object.getPrototypeOf(value) !== Object.prototype) return value;

    // Return unchanged for primitive wrapper types
    if (
      value instanceof Number ||
      value instanceof Boolean ||
      value instanceof BigInt ||
      value instanceof Symbol
    ) {
      return value;
    }

    // Only recursively scrub plain objects
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = scrubJson(v, prefs);
    }
    return out as unknown as T;
  }
  return value;
}

/**
 * Sanitize an array of journey answer rows by redacting configured PII and removing timestamps.
 *
 * Each row is shallow-cloned; if a row has `value_json`, it is recursively scrubbed according to `prefs`.
 * The `created_at` and `updated_at` properties are removed from each returned row for deterministic hashing.
 *
 * @param answers - Array of journey answer rows (objects) to sanitize
 * @param prefs - PII scrubber preferences that control which types of PII to remove
 * @returns A new array containing sanitized shallow copies of the input rows
 */
export function scrubFormAnswers(answers: Array<Record<string, any>>, prefs: PiiPrefs) {
  return answers.map((row) => {
    const copy = { ...row };

    if (copy.value_json !== undefined) {
      copy.value_json = scrubJson(copy.value_json, prefs);
    }
    // Remove timestamps for consistent hashing
    delete copy.created_at;
    delete copy.updated_at;
    return copy;
  });
}
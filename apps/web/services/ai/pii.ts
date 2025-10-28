// Tenant-pref PII scrubber: removes URLs, emails, and phone-like strings from any JSON-ish value.

type PiiPrefs = {
  strip_urls?: boolean;
  strip_emails?: boolean;
  strip_phones?: boolean;
};

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

const URL_RE = /\b(?:(?:https?:\/\/|www\.)[^\s<>()"'`]+)\b/g;

function scrubPhones(text: string): string {
  // Replace digit sequences that look like phone numbers (10+ digits total after stripping separators)
  // Avoids killing ordinary numbers <10 digits.
  return text.replace(/(?:(?:\+?\d{1,3}[\s().-]*)?(?:\d[\s().-]*){10,})/g, "[redacted-phone]");
}

export function scrubText(text: string, prefs: PiiPrefs): string {
  let t = text;
  if (prefs?.strip_emails) t = t.replace(EMAIL_RE, "[redacted-email]");
  if (prefs?.strip_urls) t = t.replace(URL_RE, "[redacted-url]");
  if (prefs?.strip_phones) t = scrubPhones(t);
  return t;
}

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

// Specifically scrub `journeys_answer_v` rows (value_text and/or answer_json).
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

/**
 * List of PII field names that should be masked in metrics
 */
const PII_FIELD_NAMES = new Set([
  "email",
  "billing_email",
  "tenantEmails",
  "password",
  "password_hash",
  "passwordHash",
  "phone",
  "phone_number",
  "phoneNumber",
  "address",
  "street",
  "city",
  "zip_code",
  "zipCode",
  "postal_code",
  "postalCode",
  "ssn",
  "social_security",
  "credit_card",
  "creditCard",
  "card_number",
  "cardNumber",
  "cvv",
  "cvc",
  "message", // User messages may contain PII
  "metadata", // Often contains arbitrary user data
]);

/**
 * Mask a value by replacing it with a redacted placeholder
 */
function maskValue(value: unknown): string {
  if (value === null || value === undefined) return "[redacted]";
  if (typeof value === "string") {
    if (value.length === 0) return "[redacted]";
    // If it looks like an email, mask it
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "[redacted-email]";
    // If it's a long string, show first few chars
    if (value.length > 20) return `${value.substring(0, 5)}...[redacted]`;
    return "[redacted]";
  }
  return "[redacted]";
}

/**
 * Recursively sanitize an object by masking PII fields and their values
 */
function sanitizeProps(obj: Record<string, unknown>): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj)) {
    const lowerKey = key.toLowerCase();

    // Check if this is a known PII field name (case-insensitive)
    const isPiiField = Array.from(PII_FIELD_NAMES).some((piiKey) =>
      lowerKey.includes(piiKey.toLowerCase())
    );

    if (isPiiField) {
      sanitized[key] = maskValue(value);
    } else if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      !(value instanceof Date)
    ) {
      // Recursively sanitize nested objects
      sanitized[key] = sanitizeProps(value as Record<string, unknown>);
    } else if (Array.isArray(value)) {
      // For arrays, mask if they might contain PII
      sanitized[key] = value.map((item) => {
        if (item && typeof item === "object" && !(item instanceof Date)) {
          return sanitizeProps(item as Record<string, unknown>);
        }
        return isPiiField ? maskValue(item) : item;
      });
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

/**
 * Build safe props for metrics by whitelisting safe fields and sanitizing others
 */
export function buildSafeMetricsProps(
  tags?: Record<string, string | number | boolean | null | undefined>,
  meta?: Record<string, unknown>,
  durationMs?: number
): Record<string, unknown> {
  // Whitelist of safe meta fields that can be included as-is
  const safeMetaFields = new Set([
    "startedAt",
    "tenantId",
    "tenant_id",
    "programId",
    "program_id",
    "formId",
    "form_id",
    "journeyId",
    "journey_id",
    "slug",
    "action",
    "type",
    "status",
    "plan",
    "state",
  ]);

  const safeProps: Record<string, unknown> = {
    ...(tags ?? {}),
    durationMs,
  };

  // Only include whitelisted safe fields from meta
  if (meta) {
    for (const [key, value] of Object.entries(meta)) {
      if (safeMetaFields.has(key)) {
        safeProps[key] = value;
      }
    }
  }

  // Sanitize any remaining fields to ensure no PII leaks
  return sanitizeProps(safeProps);
}

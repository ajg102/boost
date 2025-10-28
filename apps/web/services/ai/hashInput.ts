import crypto from "crypto";

/**
 * Produce a deterministic SHA-256 hex digest for the provided payload by serializing it.
 *
 * @param payload - Value to serialize and hash; objects and arrays are JSON-stringified (falls back to `String(payload)` if `JSON.stringify` returns nullish)
 * @returns The SHA-256 hash of the serialized payload as a lowercase hex string
 */
export function hashInput(payload: unknown): string {
  // Stable stringify if you want (here standard JSON.stringify is fine since we control shapes)
  const json = JSON.stringify(payload) ?? String(payload);
  return crypto.createHash("sha256").update(json).digest("hex");
}
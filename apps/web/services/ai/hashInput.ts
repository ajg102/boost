import crypto from "crypto";

export function hashInput(payload: unknown): string {
  // Stable stringify if you want (here standard JSON.stringify is fine since we control shapes)
  const json = JSON.stringify(payload);
  return crypto.createHash("sha256").update(json).digest("hex");
}

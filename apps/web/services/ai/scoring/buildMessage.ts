import { SCORE_SCHEMA } from "./schema";

/**
 * Builds a user-role AI message containing serialized form answers and the authoritative response schema.
 *
 * @param formAnswers - Array of form answer objects to include in the message payload
 * @returns An array with a single message object (role `"user"`) whose content is a single text block that includes the serialized `formAnswers`, the `SCORE_SCHEMA` JSON, and a directive to return only valid JSON matching the schema
 */
export function buildScoringMessage({ formAnswers }: { formAnswers: Record<string, any>[] }) {
  const text = [
    "FORM_ANSWERS:",
    JSON.stringify(formAnswers),
    "",
    "RESPONSE_SCHEMA (authoritative keys and types):",
    JSON.stringify(SCORE_SCHEMA),
    "",

    "Return ONLY valid JSON matching the schema and the template.",
  ].join("\n");

  return [
    {
      role: "user" as const,
      content: [{ type: "text" as const, text }],
    },
  ];
}
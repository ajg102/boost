import { SCORE_SCHEMA } from "./schema";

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

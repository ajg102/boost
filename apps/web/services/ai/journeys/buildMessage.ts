/**
 * Build a single Anthropic-style user message embedding context, schema, and a response template as JSON.
 *
 * Constructs a single-message payload (role: "user") whose text content concatenates serialized
 * sections: tenant preferences, available programs, form answers, session context, the authoritative
 * response JSON schema, and a required response template example. The template shows the expected
 * top-level keys (recommendations, todos, checkpoints) and example item shapes; the model is asked
 * to "Return ONLY valid JSON matching the schema and the template."
 *
 * The function serializes the provided inputs to JSON and returns an array with one message object:
 * { role: "user", content: [{ type: "text", text: string }] }.
 *
 * @param tenantPrefs - Tenant-specific preferences included verbatim in the message.
 * @param programs - Array of available program objects included verbatim in the message.
 * @param formAnswers - Array of submitted form answers included verbatim in the message.
 * @param session - Session context; must include `id` and may include `started_at`.
 * @param jsonSchema - Authoritative JSON schema describing the required response structure.
 * @returns An array containing a single user message suitable for Anthropic-style models.
 */

import { ProgramVersion } from "@boost/db";
import { AiPreferences } from "models/ai-preferences.zod";
import { RESPONSE_SCHEMA } from "./schemas";

/**
 * Constructs a single Anthropic-style user message embedding tenant preferences, available programs, form answers, an authoritative response schema, and a filled response template as JSON.
 *
 * @param tenantPrefs - The tenant AI preferences to include verbatim in the message payload.
 * @param programs - The list of program versions to include verbatim in the message payload.
 * @param formAnswers - An array of form answer records to include verbatim in the message payload.
 * @returns An array containing one message object with role `"user"` and content holding the assembled text payload.
 */
export function buildAnthropicMessagesOneBlock({
  tenantPrefs,
  programs,
  formAnswers,
}: {
  tenantPrefs: AiPreferences;
  programs: ProgramVersion[];
  formAnswers: Record<string, any>[];
}) {
  const text = [
    "TENANT_GUARDRAILS:",
    JSON.stringify(tenantPrefs),
    "",
    "AVAILABLE_PROGRAMS:",
    JSON.stringify(programs),
    "",
    "FORM_ANSWERS:",
    JSON.stringify(formAnswers),
    "",
    "RESPONSE_SCHEMA (authoritative keys and types):",
    JSON.stringify(RESPONSE_SCHEMA),
    "",
    "RESPONSE_TEMPLATE (fill every placeholder; keep structure):",
    JSON.stringify({
      recommendations: [
        {
          id: "rec-1",
          rank: 1,
          title: "Title",
          summary: "Short summary under 60 words.",
          reasons: ["Reason 1", "Reason 2"],
          programSlug: "optional-program-slug",
          score: 90,
        },
      ],
      todos: [
        {
          id: "todo-1",
          rank: 1,
          title: "Actionable step",
          description: "Optional detail",
          status: "pending",
          dueInDays: 14,
          meta: {},
        },
      ],
      checkpoints: [
        {
          id: "cp-1",
          title: "Milestone name",
          summary: "Optional",
          state: "proposed",
          targetInDays: 30,
          payload: {},
        },
      ],
    }),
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
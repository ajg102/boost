export const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    recommendations: {
      type: "array",
      items: {
        type: "object",
        required: ["id", "rank", "title", "summary", "reasons"],
        properties: {
          id: { type: "string" },
          rank: { type: "integer" },
          title: { type: "string" },
          summary: { type: "string" },
          reasons: { type: "array", items: { type: "string" } },
          programSlug: { type: "string" },
          score: { type: "number" },
        },
      },
    },
    todos: {
      type: "array",
      items: {
        type: "object",
        required: ["id", "rank", "title"],
        properties: {
          id: { type: "string" },
          rank: { type: "integer" },
          title: { type: "string" },
          description: { type: "string" },
          status: { type: "string", enum: ["pending", "in_progress", "done"] },
          dueInDays: {
            type: ["integer", "null"],
            description: "Number of days until due. May be null if tenant disables due dates.",
          },
          meta: { type: "object" },
        },
      },
    },
    checkpoints: {
      type: "array",
      items: {
        type: "object",
        required: ["id", "title"],
        properties: {
          id: { type: "string" },
          title: { type: "string" },
          summary: { type: "string" },
          state: {
            type: "string",
            enum: ["proposed", "approved", "rejected", "completed"],
          },
          targetInDays: {
            type: ["integer", "null"],
            description: "Target completion in days. May be null if tenant disables targets.",
          },
          payload: { type: "object" },
        },
      },
    },
    decision_log: {
      type: "array",
      items: { type: "string" },
      description: "High-level decision-making notes (3-5 bullets max)",
    },
  },
  required: ["recommendations", "todos", "checkpoints", "decision_log"],
} as const;

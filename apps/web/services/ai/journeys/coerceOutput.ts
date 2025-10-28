import crypto from "crypto";
import { JourneyCheckpoint, JourneyRecommendation, JourneyTodo } from "models/journey/journeys.zod";
import { v4 as uuidv4 } from "uuid";

type AgentJSON = {
  recommendations?: unknown;
  todos?: unknown;
  checkpoints?: unknown;
};

const toStr = (v: any, def = "") => (typeof v === "string" && v.length ? v : def);
const toNum = (v: any, def = 0) => (typeof v === "number" && Number.isFinite(v) ? v : def);
const toArr = (v: any) => (Array.isArray(v) ? v : []);
const uuid = () => crypto.randomUUID?.() ?? uuidv4();

/**
 * Normalize loosely-typed input into an array of JourneyRecommendation objects.
 *
 * Coerces each element to a JourneyRecommendation, ensuring `id`, `rank`, `title`, `summary`, and `reasons` have valid values; missing fields receive sensible defaults (generated `id`, `rank` at least 1, `"Untitled Recommendation"`, `"Summary pending."`, reasons defaulting to `["Reason pending."]`). `programSlug` is included only if a string, and `score` is included only if a number.
 *
 * @param raw - Input that may be a single recommendation or an array of recommendations
 * @returns An array of validated JourneyRecommendation objects
 */
function coerceRecommendations(raw: any): JourneyRecommendation[] {
  return toArr(raw).map(
    (r: any, i: number): JourneyRecommendation => ({
      id: toStr(r?.id, uuid()),
      rank: Math.max(1, toNum(r?.rank, i + 1)),
      title: toStr(r?.title, "Untitled Recommendation"),
      summary: toStr(r?.summary, "Summary pending."),
      reasons: toArr(r?.reasons).map((x) => toStr(x, "Reason pending.")) || ["Reason pending."],
      programSlug: typeof r?.programSlug === "string" ? r.programSlug : undefined,
      score: typeof r?.score === "number" ? r.score : undefined,
    })
  );
}

/**
 * Coerces loose or unknown input into a normalized array of JourneyTodo objects.
 *
 * Each todo is guaranteed to have a string `id` (generated if missing), a numeric `rank` at least 1,
 * and a `title`. `description` is included only if a string was provided. `status` is constrained to
 * "pending", "in_progress", or "done" (defaults to "pending"). `dueInDays`, if present, is an integer
 * truncated to the range 0–365. `meta` is always an object (defaults to {}).
 *
 * @param raw - A todo or array of todos in loose/unknown shape.
 * @returns An array of validated and normalized JourneyTodo objects.
 */
function coerceTodos(raw: any): JourneyTodo[] {
  return toArr(raw).map(
    (t: any, i: number): JourneyTodo => ({
      id: toStr(t?.id, uuid()),
      rank: Math.max(1, toNum(t?.rank, i + 1)),
      title: toStr(t?.title, "Untitled Task"),
      description: typeof t?.description === "string" ? t.description : undefined,
      status: ["pending", "in_progress", "done"].includes(t?.status) ? t.status : "pending",
      dueInDays:
        typeof t?.dueInDays === "number" && Number.isFinite(t?.dueInDays)
          ? Math.max(0, Math.min(365, Math.trunc(t.dueInDays)))
          : undefined,
      meta: typeof t?.meta === "object" && t?.meta ? t.meta : {},
    })
  );
}

/**
 * Normalizes a loosely-typed value into an array of JourneyCheckpoint objects.
 *
 * @param raw - The raw checkpoints input (may be a single item or an array) to coerce.
 * @returns An array of `JourneyCheckpoint` objects with validated and defaulted fields:
 *          `id`, `title`, `summary`, `state`, `targetInDays`, and `payload`.
 */
function coerceCheckpoints(raw: any): JourneyCheckpoint[] {
  return toArr(raw).map(
    (c: any): JourneyCheckpoint => ({
      id: toStr(c?.id, uuid()),
      title: toStr(c?.title, "Checkpoint"),
      summary: typeof c?.summary === "string" ? c.summary : undefined,
      state: ["proposed", "approved", "rejected", "completed"].includes(c?.state)
        ? c.state
        : "proposed",
      targetInDays:
        typeof c?.targetInDays === "number" && Number.isFinite(c?.targetInDays)
          ? Math.max(0, Math.min(730, Math.trunc(c.targetInDays)))
          : undefined,
      payload: typeof c?.payload === "object" && c?.payload ? c.payload : {},
    })
  );
}

/**
 * Normalize a loosely-typed AgentJSON into structured journey entities.
 *
 * @param json - Agent JSON with optional `recommendations`, `todos`, and `checkpoints` fields
 * @returns An object with normalized arrays:
 *  - `recommendations`: array of `JourneyRecommendation`
 *  - `todos`: array of `JourneyTodo`
 *  - `checkpoints`: array of `JourneyCheckpoint`
 */
export function coerceOutput(json: AgentJSON) {
  return {
    recommendations: coerceRecommendations(json?.recommendations),
    todos: coerceTodos(json?.todos),
    checkpoints: coerceCheckpoints(json?.checkpoints),
  };
}
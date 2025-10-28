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

export function coerceOutput(json: AgentJSON) {
  return {
    recommendations: coerceRecommendations(json?.recommendations),
    todos: coerceTodos(json?.todos),
    checkpoints: coerceCheckpoints(json?.checkpoints),
  };
}

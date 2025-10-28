import {
  JourneyMilestoneMutator,
  JourneyRecommendationMutator,
  JourneySessionId,
  JourneyTodoMutator,
  ProgramVersion,
  TenantId,
} from "@boost/types";
import { AiPreferences } from "models/ai-preferences.zod";
import { JourneyCheckpoint, JourneyRecommendation, JourneyTodo } from "models/journey/journeys.zod";

type HelperData = {
  journeySessionId: JourneySessionId;
  tenantId: TenantId;
  programs: ProgramVersion[];
  tenantPrefs: AiPreferences;
};

export const buildRecommendationInsertData = (
  recommendations: JourneyRecommendation[],
  helperData: HelperData
): JourneyRecommendationMutator[] => {
  const recRows: JourneyRecommendationMutator[] = recommendations.map((r) => ({
    journey_session_id: helperData.journeySessionId,
    tenant_id: helperData.tenantId,
    program_id: helperData.programs.find((p) => p.slug === r.programSlug)?.program_id ?? null,
    rank: r.rank,
    score: r.score?.toString() ?? null,
    title: r.title,
    summary: r.summary,
    reasons_json: JSON.stringify(r.reasons),
  }));
  return recRows;
};

export const buildTodoInsertData = (
  todos: JourneyTodo[],
  helperData: HelperData
): JourneyTodoMutator[] => {
  const defaultDue = helperData.tenantPrefs.todos.default_due_days;
  const nowMs = Date.now();

  const todoRows: JourneyTodoMutator[] = todos.map((t) => {
    // Determine if we should set a due date. Prefer explicit task-level value; fall back to tenant default; otherwise null.
    let dueAt = null;
    const effectiveDueDays =
      typeof t.dueInDays === "number" && !isNaN(t.dueInDays) && isFinite(t.dueInDays)
        ? t.dueInDays
        : typeof defaultDue === "number" && !isNaN(defaultDue) && isFinite(defaultDue)
        ? defaultDue
        : null;

    if (typeof effectiveDueDays === "number") {
      const dueAtMs = nowMs + 24 * 3600 * 1000 * effectiveDueDays;
      if (!isNaN(dueAtMs) && isFinite(dueAtMs)) {
        dueAt = new Date(dueAtMs);
      }
    }

    return {
      description: t.description ?? null,
      due_at: dueAt,
      meta_json: JSON.stringify(t.meta ?? {}),
      rank: t.rank,
      status: t.status ?? "pending",
      title: t.title,
      journey_session_id: helperData.journeySessionId,
      tenant_id: helperData.tenantId,
    };
  });
  return todoRows;
};

export const buildMilestoneInsertData = (
  milestones: JourneyCheckpoint[],
  helperData: HelperData
): JourneyMilestoneMutator[] => {
  const nowMs = Date.now();
  const defaultTarget = helperData.tenantPrefs.checkpoints.default_target_days;

  const milestoneRows: JourneyMilestoneMutator[] = milestones.map((c) => {
    const effectiveTargetDays =
      typeof c.targetInDays === "number" && isFinite(c.targetInDays)
        ? c.targetInDays
        : typeof defaultTarget === "number" && isFinite(defaultTarget)
        ? defaultTarget
        : null;

    return {
      journey_session_id: helperData.journeySessionId,
      tenant_id: helperData.tenantId,
      title: c.title,
      summary: c.summary ?? null,
      state: c.state ?? "proposed",
      target_at:
        typeof effectiveTargetDays === "number"
          ? new Date(nowMs + 24 * 3600 * 1000 * effectiveTargetDays)
          : null,
      payload_json: JSON.stringify(c.payload ?? {}),
    };
  });
  return milestoneRows;
};

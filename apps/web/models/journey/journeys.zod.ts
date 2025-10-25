// packages/types/src/journey.ts
import { z } from "zod";

export const JourneyRecommendation = z.object({
  id: z.string(),
  rank: z.number().int().min(1),
  title: z.string(),
  summary: z.string(),
  reasons: z.array(z.string()).min(1),
  programSlug: z.string().optional(),
  score: z.number().min(0).max(100).optional(),
});

export const JourneyTodo = z.object({
  id: z.string(),
  rank: z.number().int().min(1),
  title: z.string(),
  description: z.string().optional(),
  status: z.enum(["pending", "in_progress", "done"]).default("pending"),
  dueInDays: z.number().int().min(0).max(365).optional(),
  meta: z.record(z.string(), z.any()).optional(),
});

export const JourneyCheckpoint = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string().optional(),
  state: z.enum(["proposed", "approved", "rejected", "completed"]).default("proposed"),
  targetInDays: z.number().int().min(0).max(730).optional(),
  payload: z.record(z.string(), z.any()).optional(),
});

export const JourneyAgentOutput = z.object({
  recommendations: z.array(JourneyRecommendation).min(1),
  todos: z.array(JourneyTodo),
  checkpoints: z.array(JourneyCheckpoint),
});

export type JourneyRecommendation = z.infer<typeof JourneyRecommendation>;
export type JourneyTodo = z.infer<typeof JourneyTodo>;
export type JourneyCheckpoint = z.infer<typeof JourneyCheckpoint>;
export type JourneyAgentOutput = z.infer<typeof JourneyAgentOutput>;

import crypto from "crypto";

const uuid = () => crypto.randomUUID?.() ?? Math.random().toString(36).slice(2);

const Str = z
  .string()
  .transform((v) => (v ?? "").toString())
  .pipe(z.string().min(1));
const Num = z.coerce.number();

const CoerceRecommendation = z.object({
  id: z
    .string()
    .catch(uuid)
    .transform((v) => (v && v.length ? v : uuid())),
  rank: Num.int().positive().catch(1),
  title: Str.catch("Untitled Recommendation"),
  summary: z
    .string()
    .catch("")
    .transform((s) => s || "Summary pending."),
  reasons: z
    .array(z.coerce.string())
    .nonempty()
    .catch((_) => ["Reason pending."]),
  programSlug: z.string().optional().catch(undefined),
  score: z.coerce.number().min(0).max(100).optional().catch(undefined),
});

const CoerceTodo = z.object({
  id: z
    .string()
    .catch(uuid)
    .transform((v) => (v && v.length ? v : uuid())),
  rank: Num.int().positive().catch(1),
  title: Str.catch("Untitled Task"),
  description: z.string().optional().catch(undefined),
  status: z.enum(["pending", "in_progress", "done"]).catch("pending"),
  dueInDays: Num.int().min(0).max(365).optional().catch(undefined),
  meta: z.record(z.string(), z.any()).optional().catch({}),
});

const CoerceCheckpoint = z.object({
  id: z
    .string()
    .catch(uuid)
    .transform((v) => (v && v.length ? v : uuid())),
  title: Str.catch("Checkpoint"),
  summary: z.string().optional().catch(undefined),
  state: z.enum(["proposed", "approved", "rejected", "completed"]).catch("proposed"),
  targetInDays: Num.int().min(0).max(730).optional().catch(undefined),
  payload: z.record(z.string(), z.any()).optional().catch({}),
});

export const JourneyAgentOutputCoerce = z.object({
  recommendations: z.array(CoerceRecommendation).default([]),
  todos: z.array(CoerceTodo).default([]),
  checkpoints: z.array(CoerceCheckpoint).default([]),
});
export type JourneyAgentOutputCoerce = z.infer<typeof JourneyAgentOutputCoerce>;

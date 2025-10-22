import { AsyncLocalStorage } from "node:async_hooks";
import type pino from "pino";
import { v4 as uuidv4 } from "uuid";
import { logger as base } from "./index";

type Ctx = { reqId: string; route?: string; userId?: string };
const store = new AsyncLocalStorage<Ctx>();

/**
 * Runs the given async function inside a request-scoped AsyncLocalStorage context.
 *
 * Creates a context object with fields { reqId, route, userId } (generating a new `reqId`
 * with `randomUUID()` if none is provided) and invokes `fn` with that context active via the module's
 * AsyncLocalStorage `store`. All code executed while `fn` runs can read the context through `store`.
 *
 * @param init - Partial initial context; `reqId` may be omitted to generate a new one.
 * @returns The value returned by `fn`.
 */
export function runWithRequestContext<T>(init: Partial<Ctx>, fn: () => Promise<T>) {
  const ctx: Ctx = {
    reqId: init.reqId ?? uuidv4(),
    route: init.route,
    userId: init.userId,
  };
  return store.run(ctx, fn);
}

/**
 * Return a pino child logger bound to the current asynchronous request context and any extra fields.
 *
 * If a request context is active, the returned logger includes the context's `reqId` and `route` plus the provided `extra` fields. If no context is active, the returned logger is a child of the base logger containing `extra` (or an empty object when `extra` is omitted).
 *
 * @param extra - Additional fields to attach to the logger (merged with context fields when present)
 * @returns A pino.Logger instance with the appropriate bound fields
 */
export function getLogger(extra?: Record<string, unknown>): pino.Logger {
  const ctx = store.getStore();
  return ctx
    ? base.child({ reqId: ctx.reqId, route: ctx.route, ...extra })
    : base.child(extra ?? {});
}

/**
 * Returns a function that gives you a logger bound to the *current* request context
 * plus a stable component tag. Call it inside service functions.
 */
export const makeServiceLogger = (component: string) => () => getLogger({ component });

/**
 * Returns a logger bound to correlation info extracted from HTTP headers.
 *
 * Extracts `x-correlation-id` -> `reqId` and `x-router-path` -> `route` from the provided Headers
 * and merges any additional fields from `extra` before delegating to getLogger.
 *
 * @param h - Headers object to read `x-correlation-id` and `x-router-path` from
 * @param extra - Optional extra fields to merge into the logger context
 * @returns A logger scoped to the extracted header-based context and `extra` fields
 */
export function getLoggerFromHeaders(h: Headers, extra?: Record<string, unknown>) {
  return getLogger({
    reqId: h.get("x-correlation-id") ?? undefined,
    route: h.get("x-router-path") ?? undefined,
    ...extra,
  });
}

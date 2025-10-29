import pino from "pino";

declare global {
  // avoid duplicates in dev

  var __appLogger: pino.Logger | undefined;
  // expose destination in Lambda for optional flushSync()

  var __pinoDestination: any | undefined;
}

const isProd = process.env.NODE_ENV === "production";
const isTest = process.env.NODE_ENV === "test" || !!(process as any)?.env?.VITEST;
const isLambda = !!process.env.AWS_EXECUTION_ENV || !!process.env.AWS_LAMBDA_FUNCTION_NAME;
// Next.js Edge runtime (middleware, edge routes) sets globalThis.EdgeRuntime
const isEdge = typeof (globalThis as any).EdgeRuntime !== "undefined";

/** Minimal console-backed logger for Edge so we don't import Node streams there. */
function createEdgeLogger(): pino.Logger {
  const c = console;
  const edge = {
    fatal: (...a: any[]) => c.error(...a),
    error: (...a: any[]) => c.error(...a),
    warn: (...a: any[]) => c.warn(...a),
    info: (...a: any[]) => c.info(...a),
    debug: (...a: any[]) => c.debug(...a),
    trace: (...a: any[]) => c.debug(...a),
    child: () => edge,
    level: "info",
  } as any;
  return edge as pino.Logger;
}

/**
 * Create and return a configured pino logger appropriate for the current runtime/environment.
 *
 * The returned logger varies by environment:
 * - Edge runtimes: returns a minimal console-compatible logger.
 * - AWS Lambda: returns a pino logger that writes synchronously to stdout and stores the destination on `globalThis.__pinoDestination` so it can be flushed.
 * - Local development (non-production): attempts to use `pino-pretty` for human-friendly output and falls back to stdout if unavailable.
 * - Production (non-Lambda): returns a structured JSON logger writing to stdout.
 *
 * All non-Edge loggers use base options that include service and env metadata, honor LOG_LEVEL (or default to `info` in production / `debug` otherwise), and redact common sensitive fields (authorization, cookie, password, token, apiKey) from logged objects.
 *
 * @returns A configured `pino.Logger` instance appropriate for the current environment.
 */
function createLogger() {
  // IMPORTANT: never use Node transports/destinations on Edge.
  if (isEdge) return createEdgeLogger();

  const base: pino.LoggerOptions = {
    level: process.env.LOG_LEVEL ?? (isProd ? "info" : "debug"),
    base: { service: "boost", env: process.env.STAGE || process.env.NODE_ENV },
    messageKey: "message",
    // keep secrets out of logs
    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        "*.authorization",
        "*.password",
        "*.token",
        "*.apiKey",
      ],
      remove: true,
    },
  };

  // Tests: silence logger output entirely
  if (isTest) {
    return pino({ ...base, level: "silent" }, pino.destination(1));
  }

  // Lambda: write sync to stdout; no transport/thread-stream; no pretty.
  if (isLambda) {
    const dest = pino.destination({ sync: true }); // sonic-boom in sync mode
    (globalThis as any).__pinoDestination = dest;
    return pino(base, dest);
  }

  // Local dev: pretty transport if available; otherwise stdout.
  if (!isProd) {
    try {
      const pretty = require("pino-pretty")({
        colorize: true,
        singleLine: true,
        translateTime: "SYS:standard",
        ignore: "pid,hostname",
      });
      return pino(base, pretty); // <-- no thread-stream worker involved
    } catch {
      // Fallback to stdout if pino-pretty isn't installed
      return pino(base, pino.destination(1));
    }
  }

  // Generic production (non-Lambda): stdout, no transport.
  return pino(base, pino.destination(1));
}

export const logger: pino.Logger =
  globalThis.__appLogger ?? (globalThis.__appLogger = createLogger());

/** Optional: only flush in *Node on Lambda*. Never call this from middleware/Edge. */
export function flushLogsIfLambda() {
  // Guard out Edge and non-Lambda
  // @ts-ignore
  if (typeof process === "undefined") return;
  if (!process.env?.AWS_EXECUTION_ENV && !process.env?.AWS_LAMBDA_FUNCTION_NAME) return;

  try {
    (globalThis as any).__pinoDestination?.flushSync?.();
  } catch {
    // no-op
  }
}

export * from "./runWithRequestContext";

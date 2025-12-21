import { PostgresError, type PgError } from "./pg-error";

enum HttpStatus {
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  CONFLICT = 409,
  UNPROCESSABLE_ENTITY = 422,
  TOO_MANY_REQUESTS = 429,
  INTERNAL_SERVER_ERROR = 500,
  SERVICE_UNAVAILABLE = 503,
}

enum ErrorCode {
  VALIDATION_FAILED = "VALIDATION_FAILED",
  AUTH_REQUIRED = "AUTH_REQUIRED",
  FORBIDDEN = "FORBIDDEN",
  NOT_FOUND = "NOT_FOUND",
  CONFLICT = "CONFLICT",
  RATE_LIMITED = "RATE_LIMITED",
  INTERNAL = "INTERNAL",
}

enum ErrorTitle {
  ValidationError = "Validation Error",
  AuthenticationError = "Authentication Error",
  AuthorizationError = "Authorization Error",
  NotFound = "Not Found",
  Conflict = "Conflict",
  RateLimited = "Rate Limited",
  InternalError = "Internal Server Error",
  ServiceUnavailable = "Service Unavailable",
}

type DbErrorInit = {
  status?: HttpStatus;
  code?: ErrorCode;
  title?: ErrorTitle | string;
  /** Human-readable detail (Problem Details "detail") */
  message: string;
  /** Extra fields merged into the problem object (e.g., { instance, errors }) */
  details?: Record<string, unknown> | unknown;
  /** For logs only unless you include it in details or top-level */
  cause?: unknown;
  /** Correlation/trace id */
  traceId?: string;
  /** Problem Details "type" URI; default about:blank */
  typeUri?: string;
};

export type Ok<T> = { ok: true; value: T };
export type Err<E> = { ok: false; error: E };
export type Result<T, E> = Ok<T> | Err<E>;

export const ok = <T>(value: T): Ok<T> => ({ ok: true, value });
export const err = <E>(error: E): Err<E> => ({ ok: false, error });

/**
 * Type guard that narrows a Result to an Ok value.
 *
 * @param r - The result to test.
 * @returns True if `r` is an Ok result (contains a value); otherwise false.
 */
export function isOk<T, E>(r: Result<T, E>): r is Ok<T> {
  return r.ok;
}
/**
 * Type guard that returns true when a Result is an Err (error) variant.
 *
 * @param r - The Result to test.
 * @returns `true` if `r` is an `Err<E>` (i.e., contains an error), otherwise `false`.
 */
export function isErr<T, E>(r: Result<T, E>): r is Err<E> {
  return !r.ok;
}

const isEnumMember =
  <T extends object>(e: T) =>
  (value: unknown): value is T[keyof T] => {
    // For string enums, ensure the value is a string before checking inclusion.
    // For numeric enums, you might need additional checks to handle reverse mappings if present.
    if (typeof value === "string" || typeof value === "number") {
      return Object.values(e).includes(value as T[keyof T]);
    }
    return false;
  };

/**
 * Type guard that detects whether a value is a Postgres error (PgError).
 *
 * Checks that the value is a non-null object with a `code` property and that
 * the `code` is a member of the PostgresError enum.
 *
 * @returns `true` if `e` is a PgError (narrowed), otherwise `false`.
 */
export function isPgError(e: unknown): e is PgError {
  return (
    !!e &&
    typeof e === "object" &&
    "code" in (e as any) &&
    isEnumMember(PostgresError)((e as any).code)
  );
}

/**
 * Returns true when the given value is a Postgres error and its constraint equals the provided name.
 *
 * This is a safe check for unknown values; it will return false for non-PgError inputs.
 *
 * @param e - Value to inspect (may be any type)
 * @param name - Constraint name to match (e.constraint === name)
 * @returns `true` if `e` is a PgError with the specified constraint name, otherwise `false`
 */
export function hasConstraint(e: unknown, name: string) {
  return isPgError(e) && e.constraint === name;
}

const RETRYABLE = new Set<string>([
  PostgresError.T_R_SERIALIZATION_FAILURE, // 40001
  PostgresError.T_R_DEADLOCK_DETECTED, // 40P01
  PostgresError.LOCK_NOT_AVAILABLE, // 55P03
  PostgresError.TRANSACTION_TIMEOUT, // 25P04
  PostgresError.IDLE_IN_TRANSACTION_SESSION_TIMEOUT, // 25P03
  PostgresError.QUERY_CANCELED, // 57014 (often client cancel / statement timeout)
]);

const UNIQUE = new Set<string>([PostgresError.UNIQUE_VIOLATION]); // 23505
const FK = new Set<string>([PostgresError.FOREIGN_KEY_VIOLATION]); // 23503
const CHECK = new Set<string>([PostgresError.CHECK_VIOLATION]); // 23514
const NOTNULL = new Set<string>([PostgresError.NOT_NULL_VIOLATION]); // 23502

// Bad input / shape problems → 400
const BAD_INPUT = new Set<string>([
  PostgresError.INVALID_TEXT_REPRESENTATION, // 22P02 (e.g., uuid parse)
  PostgresError.INVALID_DATETIME_FORMAT, // 22007
  PostgresError.NUMERIC_VALUE_OUT_OF_RANGE, // 22003
  PostgresError.STRING_DATA_RIGHT_TRUNCATION, // 22001
  PostgresError.DATA_EXCEPTION, // 22000 (generic, be cautious)
]);

// Authz → 403
const AUTHZ = new Set<string>([PostgresError.INSUFFICIENT_PRIVILEGE]); // 42501

// Existence / DDL issues (you may prefer 500 to avoid leaking)
const DDL_NOT_FOUND = new Set<string>([
  PostgresError.UNDEFINED_TABLE, // 42P01
  PostgresError.UNDEFINED_COLUMN, // 42703
  PostgresError.UNDEFINED_OBJECT, // 42704
]);

/**
 * Convert a Postgres `PgError` into an application-friendly error shape (DbErrorInit + name).
 *
 * Produces an error object with HTTP-like `status`, `code`, `title`, `message`, `details`,
 * and preserves the original error as `cause`. The `details` object includes database
 * context (schema, table, column, constraint, hint, detail) and may include `retryable`,
 * `retryAfter`, or `sqlstate` depending on the Postgres error code. Specific Postgres
 * error families are mapped to appropriate application codes and statuses (conflicts,
 * validation failures, authorization, etc.); any unmapped code falls back to a generic
 * internal database error.
 *
 * @param err - The Postgres error to translate.
 * @param ctx - Optional context: `instance` (database instance identifier) is added to `details`,
 *   and `traceId` is copied to the resulting error's `traceId`.
 * @returns An DbErrorInit augmented with the original error `name`.
 */
export function pgErrorToAppError(
  err: PgError,
  ctx?: { instance?: string; traceId?: string }
): DbErrorInit & { name: string } {
  const baseDetails = {
    instance: ctx?.instance,
    schema: err.schema,
    table: err.table,
    column: err.column,
    constraint: err.constraint,
    detail: err.detail,
    hint: err.hint,
  };

  // Early guard: return generic INTERNAL error when code is falsy
  if (!err.code) {
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL,
      title: ErrorTitle.InternalError,
      message: "Database error.",
      details: { ...baseDetails, sqlstate: err.code },
      cause: err,
      traceId: ctx?.traceId,
      typeUri: "https://www.postgresql.org/docs/current/errcodes-appendix.html",
      name: err.name,
    };
  }

  // Retryable concurrency / lock errors
  if (RETRYABLE.has(err.code)) {
    return {
      status: HttpStatus.CONFLICT, // or 503; 409 works well for “try again”
      code: ErrorCode.CONFLICT,
      title: ErrorTitle.Conflict,
      message: "Concurrent update or lock conflict. Please retry.",
      details: { ...baseDetails, retryAfter: 0, retryable: true },
      cause: err,
      traceId: ctx?.traceId,
      typeUri: "https://www.postgresql.org/docs/current/transaction-iso.html",
      name: err.name,
    };
  }

  // Integrity constraints
  if (UNIQUE.has(err.code)) {
    return {
      status: HttpStatus.CONFLICT,
      code: ErrorCode.CONFLICT,
      title: ErrorTitle.Conflict,
      message: "Unique constraint violation.",
      details: baseDetails,
      cause: err,
      traceId: ctx?.traceId,
      typeUri: "https://www.postgresql.org/docs/current/errcodes-appendix.html",
      name: err.name,
    };
  }
  if (FK.has(err.code)) {
    return {
      status: HttpStatus.CONFLICT,
      code: ErrorCode.CONFLICT,
      title: ErrorTitle.Conflict,
      message: "Referential integrity violation.",
      details: baseDetails,
      cause: err,
      traceId: ctx?.traceId,
      typeUri: "https://www.postgresql.org/docs/current/errcodes-appendix.html",
      name: err.name,
    };
  }
  if (CHECK.has(err.code)) {
    return {
      status: HttpStatus.UNPROCESSABLE_ENTITY,
      code: ErrorCode.VALIDATION_FAILED,
      title: ErrorTitle.ValidationError,
      message: "Check constraint failed.",
      details: baseDetails,
      cause: err,
      traceId: ctx?.traceId,
      name: err.name,
      typeUri: "https://www.postgresql.org/docs/current/errcodes-appendix.html",
    };
  }
  if (NOTNULL.has(err.code)) {
    return {
      status: HttpStatus.UNPROCESSABLE_ENTITY,
      code: ErrorCode.VALIDATION_FAILED,
      title: ErrorTitle.ValidationError,
      message: "Required field was null.",
      details: baseDetails,
      cause: err,
      traceId: ctx?.traceId,
      typeUri: "https://www.postgresql.org/docs/current/errcodes-appendix.html",
      name: err.name,
    };
  }

  // Bad input
  if (BAD_INPUT.has(err.code)) {
    return {
      status: HttpStatus.BAD_REQUEST,
      code: ErrorCode.VALIDATION_FAILED,
      title: ErrorTitle.ValidationError,
      message: "Invalid input for database field.",
      typeUri: "https://www.postgresql.org/docs/current/errcodes-appendix.html",
      details: baseDetails,
      cause: err,
      traceId: ctx?.traceId,
      name: err.name,
    };
  }

  // Authorization
  if (AUTHZ.has(err.code)) {
    return {
      status: HttpStatus.FORBIDDEN,
      code: ErrorCode.FORBIDDEN,
      title: ErrorTitle.AuthorizationError,
      message: "Insufficient database privileges.",
      typeUri: "https://www.postgresql.org/docs/current/errcodes-appendix.html",
      details: baseDetails,
      cause: err,
      traceId: ctx?.traceId,
      name: err.name,
    };
  }

  // DDL missing — choose 500 to avoid leaking schema existence
  if (DDL_NOT_FOUND.has(err.code)) {
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL,
      title: ErrorTitle.InternalError,
      message: "Database object not found.",
      typeUri: "https://www.postgresql.org/docs/current/errcodes-appendix.html",
      details: baseDetails,
      cause: err,
      traceId: ctx?.traceId,
      name: err.name,
    };
  }

  // Fallback: keep it generic
  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    code: ErrorCode.INTERNAL,
    title: ErrorTitle.InternalError,
    message: "Database error.",
    details: { ...baseDetails, sqlstate: err.code },
    cause: err,
    traceId: ctx?.traceId,
    typeUri: "https://www.postgresql.org/docs/current/errcodes-appendix.html",
    name: err.name,
  };
}

/**
 * Convert a Promise<T> into a Result that maps Postgres errors to application errors.
 *
 * If the promise resolves, returns Ok with the value. If it rejects with a PgError,
 * returns Err containing the DbErrorInit produced by `pgErrorToAppError`. Any other
 * rejection is rethrown.
 *
 * @param p - Promise producing the value to wrap
 * @returns A Promise resolving to either Ok<T> or Err<DbErrorInit & { name: string }>
 */
export async function asDbResult<T>(
  p: Promise<T>
): Promise<Result<T, DbErrorInit & { name: string }>> {
  try {
    const value = await p;
    return ok(value);
  } catch (e: unknown) {
    if (!isPgError(e)) throw e;
    return err(pgErrorToAppError(e));
  }
}

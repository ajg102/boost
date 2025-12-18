import { ErrorCode, ErrorTitle, HttpErrorStatus, type ApiErrorInit } from "./common";
import { PostgresError } from "./pg-error";

export type PgError = Error & {
  code?: PostgresError; // '23505', '22P02', etc
  constraint?: string; // named constraint
  schema?: string;
  table?: string;
  column?: string;
};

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
 * Type guard that checks whether a value is a PostgreSQL error (PgError).
 *
 * Returns true for non-null objects that have a `code` property whose value is a member of the `PostgresError` enum.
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
 * Checks whether a value is a Postgres error with a specific constraint name.
 *
 * @param e - Value to test; typically an Error or unknown runtime value.
 * @param name - The constraint name to compare against the error's `constraint` field.
 * @returns `true` if `e` is a PgError and its `constraint` equals `name`; otherwise `false`.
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
 * Convert a PostgreSQL error (PgError) into the application's ApiErrorInit shape for API responses.
 *
 * Builds a consistent error object including status, code, title, message, details and the original
 * error as `cause`. Mapping is driven by the PostgreSQL `code` (SQLSTATE) into categories such as
 * retryable/concurrency, unique/foreign-key/check/not-null/bad-input/authorization/DDL-missing and a
 * generic fallback.
 *
 * The generated `details` include the database context (instance, schema, table, column, constraint)
 * and may include extras:
 * - Retryable conflicts: adds `retryable: true` and `retryAfter: 0` and a PostgreSQL transaction docs `typeUri`.
 * - Fallback/internal: includes `sqlstate` (the raw `err.code`) and a `typeUri` to the errcodes appendix.
 *
 * @param err - The Postgres error to map (may include code, constraint, schema, table, column, detail, hint).
 * @param ctx - Optional context: `instance` (service instance id) and `traceId` (request trace identifier).
 * @returns An ApiErrorInit suitable for returning from API handlers.
 */
export function pgErrorToApiError(
  err: PgError,
  ctx?: { instance?: string; traceId?: string }
): ApiErrorInit {
  const baseDetails = {
    instance: ctx?.instance,
    schema: err.schema,
    table: err.table,
    column: err.column,
    constraint: err.constraint,
  };

  // Retryable concurrency / lock errors
  if (RETRYABLE.has(err.code!)) {
    return {
      status: HttpErrorStatus.CONFLICT, // or 503; 409 works well for “try again”
      code: ErrorCode.CONFLICT,
      title: ErrorTitle.Conflict,
      message: "Concurrent update or lock conflict. Please retry.",
      details: { ...baseDetails, retryAfter: 0, retryable: true },
      cause: err,
      traceId: ctx?.traceId,
      typeUri: "https://www.postgresql.org/docs/current/transaction-iso.html",
    };
  }

  // Integrity constraints
  if (UNIQUE.has(err.code!)) {
    return {
      status: HttpErrorStatus.CONFLICT,
      code: ErrorCode.CONFLICT,
      title: ErrorTitle.Conflict,
      message: "Unique constraint violation.",
      details: baseDetails,
      cause: err,
      traceId: ctx?.traceId,
      typeUri: "https://www.postgresql.org/docs/current/errcodes-appendix.html",
    };
  }
  if (FK.has(err.code!)) {
    return {
      status: HttpErrorStatus.CONFLICT,
      code: ErrorCode.CONFLICT,
      title: ErrorTitle.Conflict,
      message: "Referential integrity violation.",
      details: baseDetails,
      cause: err,
      traceId: ctx?.traceId,
    };
  }
  if (CHECK.has(err.code!)) {
    return {
      status: HttpErrorStatus.UNPROCESSABLE_ENTITY,
      code: ErrorCode.VALIDATION_FAILED,
      title: ErrorTitle.ValidationError,
      message: "Check constraint failed.",
      details: baseDetails,
      cause: err,
      traceId: ctx?.traceId,
    };
  }
  if (NOTNULL.has(err.code!)) {
    return {
      status: HttpErrorStatus.UNPROCESSABLE_ENTITY,
      code: ErrorCode.VALIDATION_FAILED,
      title: ErrorTitle.ValidationError,
      message: "Required field was null.",
      details: baseDetails,
      cause: err,
      traceId: ctx?.traceId,
    };
  }

  // Bad input
  if (BAD_INPUT.has(err.code!)) {
    return {
      status: HttpErrorStatus.BAD_REQUEST,
      code: ErrorCode.VALIDATION_FAILED,
      title: ErrorTitle.ValidationError,
      message: "Invalid input for database field.",
      details: baseDetails,
      cause: err,
      traceId: ctx?.traceId,
    };
  }

  // Authorization
  if (AUTHZ.has(err.code!)) {
    return {
      status: HttpErrorStatus.FORBIDDEN,
      code: ErrorCode.FORBIDDEN,
      title: ErrorTitle.AuthorizationError,
      message: "Insufficient database privileges.",
      details: baseDetails,
      cause: err,
      traceId: ctx?.traceId,
    };
  }

  // DDL missing — choose 500 to avoid leaking schema existence
  if (DDL_NOT_FOUND.has(err.code!)) {
    return {
      status: HttpErrorStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL,
      title: ErrorTitle.InternalError,
      message: "Database object not found.",
      details: baseDetails,
      cause: err,
      traceId: ctx?.traceId,
    };
  }

  // Fallback: keep it generic
  return {
    status: HttpErrorStatus.INTERNAL_SERVER_ERROR,
    code: ErrorCode.INTERNAL,
    title: ErrorTitle.InternalError,
    message: "Database error.",
    details: { ...baseDetails, sqlstate: err.code },
    cause: err,
    traceId: ctx?.traceId,
    typeUri: "https://www.postgresql.org/docs/current/errcodes-appendix.html",
  };
}

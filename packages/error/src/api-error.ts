import {
  defaultSafeMessage,
  ErrorCode,
  ErrorTitle,
  HttpErrorStatus,
  httpUrl,
  type ApiErrorInit,
} from "./common";
import { isPgError, pgErrorToApiError } from "./pg-error-map";
import { isZodError, zodIssues } from "./zod-error";

export type RouteErrorBody = {
  type: string;
  code: ErrorCode;
  title: ErrorTitle | string;
  status: HttpErrorStatus;
  /** Optional: occurrence identifier (RFC7807) */
  instance?: string;
  /** Optional: bucket for non-object details; object details are flattened as extensions */
  details?: unknown;
  /** Optional: unique trace / correlation id if you attach one upstream */
  traceId?: string;
  detail: string;
};

export class ApiError extends Error {
  readonly status: HttpErrorStatus;
  readonly code: ErrorCode;
  readonly title: ErrorTitle | string;
  readonly safeMessage: string;
  readonly details?: unknown;
  private traceId?: string;
  readonly typeUri?: string;
  readonly cause?: unknown;

  constructor(init: ApiErrorInit) {
    super(init.message);
    this.name = "ApiError";
    this.status = init.status ?? HttpErrorStatus.INTERNAL_SERVER_ERROR;
    this.code = init.code ?? ErrorCode.INTERNAL;
    this.title = init.title ?? ErrorTitle.InternalError;
    this.safeMessage = init.safeMessage ?? defaultSafeMessage(this.status);
    this.details = init.details;
    this.cause = init.cause;
    this.traceId = init.traceId;
    this.typeUri = init.typeUri ?? "about:blank";
  }

  attachTraceId(traceId: string) {
    this.traceId = traceId;
    return this;
  }

  /** Convert to the standard wire shape */
  toResponse(instance?: string): {
    status: number;
    body: RouteErrorBody;
    type: "application/problem+json";
  } {
    const base: RouteErrorBody = {
      type: this.typeUri ?? "about:blank",
      title: this.title,
      status: this.status,
      detail: this.safeMessage,
      code: this.code, // extension member (allowed)
      traceId: this.traceId, // extension member (allowed)
      instance: instance,
    };

    // If details is an object, extract standard RFC 7807 fields and extensions
    if (this.details && typeof this.details === "object" && !Array.isArray(this.details)) {
      const detailsObj = this.details as Record<string, unknown>;

      // Spread remaining fields as extensions (excluding reserved fields)
      const { type, title, status, detail, code, traceId, ...rest } = detailsObj;
      Object.assign(base, rest);
    } else if (this.details !== undefined) {
      base.details = this.details; // fallback bucket
    }

    return {
      status: this.status,
      body: base,
      type: "application/problem+json",
    };
  }

  /** Fields you might send to your logger (pino/winston/etc.) */
  toLogFields(extra?: Record<string, unknown>) {
    return {
      err_name: this.name,
      err_code: this.code,
      err_title: this.title,
      http_status: this.status,
      message: this.message,
      traceId: this.traceId,
      details: this.details, // ensure this is scrubbed of PII if needed
      cause:
        this.cause instanceof Error
          ? {
              name: this.cause.name,
              message: this.cause.message,
              stack: this.cause.stack,
            }
          : this.cause,
      ...extra,
    };
  }

  /** Create an ApiError from anything (Error, ZodError, string, unknown) */
  static from(
    err: unknown,
    opts?: {
      /** Helpful for logs: e.g., "CreateTenant" */
      titleForLogs?: string;
      /** Override default status for non-Zod errors */
      defaultStatus?: HttpErrorStatus;
      /** Attach a trace/correlation id */
      traceId?: string;
      instance?: string; // Problem Details "instance" (e.g., route or URL)
      typeUri?: string; // Problem Details "type" URI
    }
  ): ApiError {
    // Validation (Zod) → 422 with structured issues
    if (isZodError(err)) {
      return new ApiError({
        status: HttpErrorStatus.UNPROCESSABLE_ENTITY,
        code: ErrorCode.VALIDATION_FAILED,
        title: ErrorTitle.ValidationError,
        message: "Request validation failed.",
        details: { instance: opts?.instance, errors: zodIssues(err) },
        cause: err,
        traceId: opts?.traceId,
        typeUri: opts?.typeUri,
      });
    }

    if (isPgError(err)) {
      const init = pgErrorToApiError(err, {
        instance: opts?.instance,
        traceId: opts?.traceId,
      });
      return new ApiError(init);
    }

    // Already an ApiError → pass through (but attach optional traceId)
    if (err instanceof ApiError) {
      const existingDetails = err.details;
      let mergedDetails = existingDetails;
      if (opts?.instance) {
        if (
          !existingDetails ||
          typeof existingDetails !== "object" ||
          Array.isArray(existingDetails)
        ) {
          // Preserve original details by wrapping alongside instance
          mergedDetails = { instance: opts.instance, details: existingDetails };
        } else if (!("instance" in existingDetails)) {
          mergedDetails = { ...existingDetails, instance: opts.instance };
        }
      }
      return new ApiError({
        status: err.status,
        code: err.code,
        title: err.title,
        message: err.message,
        details: mergedDetails,
        cause: err.cause,
        traceId: opts?.traceId || err.traceId,
        typeUri: opts?.typeUri || err.typeUri,
      });
    }

    // Native Error → 500 (or supplied default)
    if (err instanceof Error) {
      return new ApiError({
        status: opts?.defaultStatus ?? HttpErrorStatus.INTERNAL_SERVER_ERROR,
        code: ErrorCode.INTERNAL,
        title: opts?.titleForLogs ?? ErrorTitle.InternalError,
        message: err.message || "Unexpected error.",
        details: { instance: opts?.instance },
        cause: err,
        traceId: opts?.traceId,
        typeUri: opts?.typeUri,
      });
    }

    return new ApiError({
      status: opts?.defaultStatus ?? HttpErrorStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL,
      title: opts?.titleForLogs ?? ErrorTitle.InternalError,
      message: "Unexpected error.",
      details: { value: err, instance: opts?.instance },
      traceId: opts?.traceId,
      typeUri: opts?.typeUri,
    });
  }

  // Convenience constructors you can use where appropriate (but prefer to use the static from method)
  static notFound(
    message = "Resource not found.",
    options?: {
      safeMessage?: string;
      details?: unknown;
      traceId?: string;
      cause?: unknown;
      typeUri?: string;
    }
  ) {
    return new ApiError({
      status: HttpErrorStatus.NOT_FOUND,
      code: ErrorCode.NOT_FOUND,
      title: ErrorTitle.NotFound,
      message,
      safeMessage: options?.safeMessage,
      details: options?.details,
      traceId: options?.traceId,
      cause: options?.cause,
      typeUri: options?.typeUri ?? httpUrl(HttpErrorStatus.NOT_FOUND),
    });
  }

  static forbidden(
    message = "You do not have permission to perform this action.",
    options?: {
      safeMessage?: string;
      details?: unknown;
      traceId?: string;
      cause?: unknown;
      typeUri?: string;
    }
  ) {
    return new ApiError({
      status: HttpErrorStatus.FORBIDDEN,
      code: ErrorCode.FORBIDDEN,
      title: ErrorTitle.AuthorizationError,
      message,
      safeMessage: options?.safeMessage,
      details: options?.details,
      traceId: options?.traceId,
      cause: options?.cause,
      typeUri: options?.typeUri ?? httpUrl(HttpErrorStatus.FORBIDDEN),
    });
  }

  static unauthorized(
    message = "Authentication required.",
    options?: {
      safeMessage?: string;
      details?: unknown;
      traceId?: string;
      cause?: unknown;
      typeUri?: string;
    }
  ) {
    return new ApiError({
      status: HttpErrorStatus.UNAUTHORIZED,
      code: ErrorCode.AUTH_REQUIRED,
      title: ErrorTitle.AuthenticationError,
      message,
      safeMessage: options?.safeMessage,
      details: options?.details,
      traceId: options?.traceId,
      cause: options?.cause,
      typeUri: options?.typeUri ?? httpUrl(HttpErrorStatus.UNAUTHORIZED),
    });
  }

  static badRequest(
    message = "Bad Request.",
    options?: {
      safeMessage?: string;
      details?: unknown;
      traceId?: string;
      cause?: unknown;
      typeUri?: string;
    }
  ) {
    return new ApiError({
      status: HttpErrorStatus.BAD_REQUEST,
      code: ErrorCode.BAD_REQUEST,
      title: ErrorTitle.BadRequest,
      message,
      safeMessage: options?.safeMessage,
      details: options?.details,
      traceId: options?.traceId,
      cause: options?.cause,
      typeUri: options?.typeUri ?? httpUrl(HttpErrorStatus.BAD_REQUEST),
    });
  }

  static internalError(
    message = "Unknown error.",
    options?: {
      safeMessage?: string;
      details?: unknown;
      traceId?: string;
      cause?: unknown;
      typeUri?: string;
    }
  ) {
    return new ApiError({
      status: HttpErrorStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL,
      title: ErrorTitle.InternalError,
      message,
      safeMessage: options?.safeMessage,
      details: options?.details,
      traceId: options?.traceId,
      cause: options?.cause,
      typeUri: options?.typeUri ?? httpUrl(HttpErrorStatus.INTERNAL_SERVER_ERROR),
    });
  }

  static conflict(
    message = "A conflicting resource or action already exists.",
    options?: {
      safeMessage?: string;
      details?: unknown;
      traceId?: string;
      cause?: unknown;
      typeUri?: string;
    }
  ) {
    return new ApiError({
      status: HttpErrorStatus.CONFLICT,
      code: ErrorCode.CONFLICT,
      title: ErrorTitle.Conflict,
      message,
      safeMessage: options?.safeMessage,
      details: options?.details,
      traceId: options?.traceId,
      cause: options?.cause,
      typeUri: options?.typeUri ?? httpUrl(HttpErrorStatus.CONFLICT),
    });
  }

  static unprocessableEntity(
    message = "Request validation failed.",
    options?: {
      safeMessage?: string;
      details?: unknown;
      traceId?: string;
      cause?: unknown;
      typeUri?: string;
    }
  ) {
    return new ApiError({
      status: HttpErrorStatus.UNPROCESSABLE_ENTITY,
      code: ErrorCode.VALIDATION_FAILED,
      title: ErrorTitle.ValidationError,
      message,
      safeMessage: options?.safeMessage,
      details: options?.details,
      traceId: options?.traceId,
      cause: options?.cause,
      typeUri: options?.typeUri ?? httpUrl(HttpErrorStatus.UNPROCESSABLE_ENTITY),
    });
  }

  static tooManyRequests(
    message = "Too many requests — please slow down and try again.",
    options?: {
      safeMessage?: string;
      details?: unknown;
      traceId?: string;
      cause?: unknown;
      typeUri?: string;
    }
  ) {
    return new ApiError({
      status: HttpErrorStatus.TOO_MANY_REQUESTS,
      code: ErrorCode.RATE_LIMITED,
      title: ErrorTitle.RateLimited,
      message,
      safeMessage: options?.safeMessage,
      details: options?.details,
      traceId: options?.traceId,
      cause: options?.cause,
      typeUri: options?.typeUri ?? httpUrl(HttpErrorStatus.TOO_MANY_REQUESTS),
    });
  }

  static methodNotAllowed(
    message = "This HTTP method is not allowed for this resource.",
    options?: {
      safeMessage?: string;
      details?: unknown;
      traceId?: string;
      cause?: unknown;
      typeUri?: string;
    }
  ) {
    return new ApiError({
      status: HttpErrorStatus.METHOD_NOT_ALLOWED,
      code: ErrorCode.METHOD_NOT_ALLOWED,
      title: ErrorTitle.MethodNotAllowed,
      message,
      safeMessage: options?.safeMessage,
      details: options?.details,
      traceId: options?.traceId,
      cause: options?.cause,
      typeUri: options?.typeUri ?? httpUrl(HttpErrorStatus.METHOD_NOT_ALLOWED),
    });
  }

  static requestTimeout(
    message = "The request took too long to complete. Please try again.",
    options?: {
      safeMessage?: string;
      details?: unknown;
      traceId?: string;
      cause?: unknown;
      typeUri?: string;
    }
  ) {
    return new ApiError({
      status: HttpErrorStatus.REQUEST_TIMEOUT,
      code: ErrorCode.REQUEST_TIMEOUT,
      title: ErrorTitle.RequestTimeout,
      message,
      safeMessage: options?.safeMessage,
      details: options?.details,
      traceId: options?.traceId,
      cause: options?.cause,
      typeUri: options?.typeUri ?? httpUrl(HttpErrorStatus.REQUEST_TIMEOUT),
    });
  }

  static payloadTooLarge(
    message = "The request payload is too large. Please reduce the size and try again.",
    options?: {
      safeMessage?: string;
      details?: unknown;
      traceId?: string;
      cause?: unknown;
      typeUri?: string;
    }
  ) {
    return new ApiError({
      status: HttpErrorStatus.PAYLOAD_TOO_LARGE,
      code: ErrorCode.PAYLOAD_TOO_LARGE,
      title: ErrorTitle.PayloadTooLarge,
      message,
      safeMessage: options?.safeMessage,
      details: options?.details,
      traceId: options?.traceId,
      cause: options?.cause,
      typeUri: options?.typeUri ?? httpUrl(HttpErrorStatus.PAYLOAD_TOO_LARGE),
    });
  }

  static unsupportedMediaType(
    message = "The media type of the request is not supported.",
    options?: {
      safeMessage?: string;
      details?: unknown;
      traceId?: string;
      cause?: unknown;
      typeUri?: string;
    }
  ) {
    return new ApiError({
      status: HttpErrorStatus.UNSUPPORTED_MEDIA_TYPE,
      code: ErrorCode.UNSUPPORTED_MEDIA_TYPE,
      title: ErrorTitle.UnsupportedMediaType,
      message,
      safeMessage: options?.safeMessage,
      details: options?.details,
      traceId: options?.traceId,
      cause: options?.cause,
      typeUri: options?.typeUri ?? httpUrl(HttpErrorStatus.UNSUPPORTED_MEDIA_TYPE),
    });
  }

  static notImplemented(
    message = "This feature is not yet implemented.",
    options?: {
      safeMessage?: string;
      details?: unknown;
      traceId?: string;
      cause?: unknown;
      typeUri?: string;
    }
  ) {
    return new ApiError({
      status: HttpErrorStatus.NOT_IMPLEMENTED,
      code: ErrorCode.NOT_IMPLEMENTED,
      title: ErrorTitle.NotImplemented,
      message,
      safeMessage: options?.safeMessage,
      details: options?.details,
      traceId: options?.traceId,
      cause: options?.cause,
      typeUri: options?.typeUri ?? httpUrl(HttpErrorStatus.NOT_IMPLEMENTED),
    });
  }

  static badGateway(
    message = "A gateway error occurred. Please try again later.",
    options?: {
      safeMessage?: string;
      details?: unknown;
      traceId?: string;
      cause?: unknown;
      typeUri?: string;
    }
  ) {
    return new ApiError({
      status: HttpErrorStatus.BAD_GATEWAY,
      code: ErrorCode.BAD_GATEWAY,
      title: ErrorTitle.BadGateway,
      message,
      safeMessage: options?.safeMessage,
      details: options?.details,
      traceId: options?.traceId,
      cause: options?.cause,
      typeUri: options?.typeUri ?? httpUrl(HttpErrorStatus.BAD_GATEWAY),
    });
  }

  static serviceUnavailable(
    message = "Service is temporarily unavailable. Please try again later.",
    options?: {
      safeMessage?: string;
      details?: unknown;
      traceId?: string;
      cause?: unknown;
      typeUri?: string;
    }
  ) {
    return new ApiError({
      status: HttpErrorStatus.SERVICE_UNAVAILABLE,
      code: ErrorCode.SERVICE_UNAVAILABLE,
      title: ErrorTitle.ServiceUnavailable,
      message,
      safeMessage: options?.safeMessage,
      details: options?.details,
      traceId: options?.traceId,
      cause: options?.cause,
      typeUri: options?.typeUri ?? httpUrl(HttpErrorStatus.SERVICE_UNAVAILABLE),
    });
  }
}

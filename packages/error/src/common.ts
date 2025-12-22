export enum HttpErrorStatus {
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  METHOD_NOT_ALLOWED = 405,
  REQUEST_TIMEOUT = 408,
  CONFLICT = 409,
  PAYLOAD_TOO_LARGE = 413,
  UNSUPPORTED_MEDIA_TYPE = 415,
  UNPROCESSABLE_ENTITY = 422,
  TOO_MANY_REQUESTS = 429,
  INTERNAL_SERVER_ERROR = 500,
  NOT_IMPLEMENTED = 501,
  BAD_GATEWAY = 502,
  SERVICE_UNAVAILABLE = 503,
  GATEWAY_TIMEOUT = 504,
}

export enum ErrorCode {
  VALIDATION_FAILED = "VALIDATION_FAILED",
  AUTH_REQUIRED = "AUTH_REQUIRED",
  FORBIDDEN = "FORBIDDEN",
  NOT_FOUND = "NOT_FOUND",
  METHOD_NOT_ALLOWED = "METHOD_NOT_ALLOWED",
  REQUEST_TIMEOUT = "REQUEST_TIMEOUT",
  BAD_REQUEST = "BAD_REQUEST",
  CONFLICT = "CONFLICT",
  PAYLOAD_TOO_LARGE = "PAYLOAD_TOO_LARGE",
  UNSUPPORTED_MEDIA_TYPE = "UNSUPPORTED_MEDIA_TYPE",
  RATE_LIMITED = "RATE_LIMITED",
  INTERNAL = "INTERNAL",
  NOT_IMPLEMENTED = "NOT_IMPLEMENTED",
  BAD_GATEWAY = "BAD_GATEWAY",
  SERVICE_UNAVAILABLE = "SERVICE_UNAVAILABLE",
  GATEWAY_TIMEOUT = "GATEWAY_TIMEOUT",
}

export enum ErrorTitle {
  ValidationError = "Validation Error",
  AuthenticationError = "Authentication Error",
  AuthorizationError = "Authorization Error",
  NotFound = "Not Found",
  MethodNotAllowed = "Method Not Allowed",
  RequestTimeout = "Request Timeout",
  BadRequest = "Bad Request",
  Conflict = "Conflict",
  PayloadTooLarge = "Payload Too Large",
  UnsupportedMediaType = "Unsupported Media Type",
  RateLimited = "Rate Limited",
  InternalError = "Internal Server Error",
  NotImplemented = "Not Implemented",
  ServiceUnavailable = "Service Unavailable",
  BadGateway = "Bad Gateway",
  GatewayTimeout = "Gateway Timeout",
}

export type ApiErrorInit = {
  status?: HttpErrorStatus;
  code?: ErrorCode;
  title?: ErrorTitle | string;
  /** Human-readable detail (Problem Details "detail") */
  message: string;
  /** Safe human-readable detail (Problem Details "detail") */
  safeMessage?: string;
  /** Extra fields merged into the problem object (e.g., { instance, errors }) */
  details?: unknown;
  /** For logs only unless you include it in details or top-level */
  cause?: unknown;
  /** Correlation/trace id */
  traceId?: string;
  /** Problem Details "type" URI; default about:blank */
  typeUri?: string;
};

/**
 * Provide a safe, user-facing default message for an HTTP error status.
 *
 * @param status - The HTTP status enum value to map to a default message.
 * @returns A short, user-facing message appropriate for the given HTTP status.
 */
export function defaultSafeMessage(status: HttpErrorStatus): string {
  switch (status) {
    case HttpErrorStatus.BAD_REQUEST:
      return "The request could not be understood. Please check your input.";
    case HttpErrorStatus.UNAUTHORIZED:
      return "You need to sign in to continue.";
    case HttpErrorStatus.FORBIDDEN:
      return "You don't have access to perform this action.";
    case HttpErrorStatus.NOT_FOUND:
      return "We couldn't find what you're looking for.";
    case HttpErrorStatus.METHOD_NOT_ALLOWED:
      return "This HTTP method is not allowed for this resource.";
    case HttpErrorStatus.REQUEST_TIMEOUT:
      return "The request took too long to complete. Please try again.";
    case HttpErrorStatus.CONFLICT:
      return "A conflicting resource or action already exists.";
    case HttpErrorStatus.PAYLOAD_TOO_LARGE:
      return "The request payload is too large. Please reduce the size and try again.";
    case HttpErrorStatus.UNSUPPORTED_MEDIA_TYPE:
      return "The media type of the request is not supported.";
    case HttpErrorStatus.UNPROCESSABLE_ENTITY:
      return "Some inputs look off. Please review and try again.";
    case HttpErrorStatus.TOO_MANY_REQUESTS:
      return "Too many requests — please slow down and try again.";
    case HttpErrorStatus.INTERNAL_SERVER_ERROR:
      return "Something went wrong. Please try again.";
    case HttpErrorStatus.NOT_IMPLEMENTED:
      return "This feature is not yet implemented.";
    case HttpErrorStatus.BAD_GATEWAY:
      return "A gateway error occurred. Please try again later.";
    case HttpErrorStatus.SERVICE_UNAVAILABLE:
      return "Service is temporarily unavailable. Please try again later.";
    case HttpErrorStatus.GATEWAY_TIMEOUT:
      return "The request took too long. Please try again.";
    default:
      return "Request could not be completed.";
  }
}

/**
 * Constructs the MDN documentation URL for a given HTTP status code.
 *
 * @param status - The HTTP status code to build the URL for.
 * @returns The MDN documentation URL for the provided status code (e.g. `https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/404`)
 */
export function httpUrl(status: HttpErrorStatus): string {
  return `https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/${status}`;
}
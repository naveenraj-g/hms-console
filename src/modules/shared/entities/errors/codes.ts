/**
 * Stable error codes shared by the server and the client. Framework-free.
 *
 * The server never sends prose to the UI: it sends one of these codes, and the client shows the
 * translated message `errors.codes.<CODE>` (en, hi, ta). Only `detail` (text from an upstream
 * system such as the FHIR server) is shown as-is, and only for errors marked safe to show.
 */
export const ERROR_CODES = [
  /** The submitted values failed validation (field errors say which). */
  "INVALID_INPUT",
  /** No valid session: the user must sign in again. */
  "UNAUTHENTICATED",
  /** Signed in, but not allowed to do this. */
  "FORBIDDEN",
  "NOT_FOUND",
  /** The change clashes with existing data (duplicate, edited by someone else). */
  "CONFLICT",
  /** Other records still depend on this one, so it cannot be switched off or removed yet (the screens list them). */
  "HAS_DEPENDENCIES",
  "RATE_LIMITED",
  /** An upstream system (FHIR server) refused the data (its 400 or 422). */
  "UPSTREAM_REJECTED",
  /** An upstream system is down, too slow or unreachable (5xx, timeout, network). */
  "UPSTREAM_UNAVAILABLE",
  /** An upstream system answered with data in an unexpected shape. */
  "UPSTREAM_BAD_RESPONSE",
  /** Anything unexpected. Details stay in the server log, found by `reference`. */
  "INTERNAL",
  /** Browser only, never sent by the server: the request did not reach the server (offline, dropped). */
  "NETWORK",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export const isErrorCode = (value: unknown): value is ErrorCode =>
  typeof value === "string" && (ERROR_CODES as readonly string[]).includes(value);

/** HTTP status to use for each code (for route handlers and for mapping upstream answers). */
export const STATUS_BY_CODE: Readonly<Record<ErrorCode, number>> = {
  INVALID_INPUT: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  HAS_DEPENDENCIES: 409,
  RATE_LIMITED: 429,
  UPSTREAM_REJECTED: 422,
  UPSTREAM_UNAVAILABLE: 503,
  UPSTREAM_BAD_RESPONSE: 502,
  INTERNAL: 500,
  NETWORK: 503,
};

/** Error code for an HTTP status returned by an upstream system. */
export function codeFromUpstreamStatus(status: number | undefined): ErrorCode {
  switch (status) {
    case 400:
    case 422:
      return "UPSTREAM_REJECTED";
    case 401:
      return "UNAUTHENTICATED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 409:
      return "CONFLICT";
    case 429:
      return "RATE_LIMITED";
    default:
      return "UPSTREAM_UNAVAILABLE";
  }
}

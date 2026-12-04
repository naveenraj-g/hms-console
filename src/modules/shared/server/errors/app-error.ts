import "server-only";

import { STATUS_BY_CODE, type ErrorCode } from "@/modules/shared/entities/errors";

/** Codes whose `message` may contain internals (hosts, schema paths), so it is never sent to the browser. */
const HIDDEN_MESSAGE_CODES: readonly ErrorCode[] = ["INTERNAL", "UPSTREAM_BAD_RESPONSE", "UPSTREAM_UNAVAILABLE"];

export interface AppErrorOptions {
  /** May `message` be shown to the user as `detail`? Default: yes, except for the codes above. */
  expose?: boolean;
  /** Field errors keyed by dotted path, shown on the matching form fields. */
  fieldErrors?: Record<string, string[]>;
  /** Extra data for the log only (never sent to the browser). */
  metadata?: Record<string, unknown>;
  cause?: unknown;
}

/**
 * The one error type thrown on purpose by server code (services, actions, guards).
 * Carries a stable `code` for the UI, the HTTP `status`, and whether its message is safe to show.
 * Anything else that reaches the action boundary is treated as an unexpected `INTERNAL` error.
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly expose: boolean;
  readonly fieldErrors?: Record<string, string[]>;
  readonly metadata?: Record<string, unknown>;

  constructor(code: ErrorCode, message: string, options: AppErrorOptions = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = new.target.name;
    this.code = code;
    this.status = STATUS_BY_CODE[code];
    this.expose = options.expose ?? !HIDDEN_MESSAGE_CODES.includes(code);
    this.fieldErrors = options.fieldErrors;
    this.metadata = options.metadata;
  }
}

export class ValidationError extends AppError {
  constructor(message = "Invalid input", fieldErrors?: Record<string, string[]>) {
    super("INVALID_INPUT", message, { fieldErrors });
  }
}

export class UnauthenticatedError extends AppError {
  constructor(message = "Not signed in") {
    super("UNAUTHENTICATED", message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Not allowed", metadata?: Record<string, unknown>) {
    super("FORBIDDEN", message, { metadata });
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Not found") {
    super("NOT_FOUND", message);
  }
}

export class ConflictError extends AppError {
  constructor(message = "Conflict") {
    super("CONFLICT", message);
  }
}

/** Other records still depend on this one (child records, services, an occupied bed): the user is told to deal with those first. */
export class DependenciesError extends AppError {
  constructor(message = "Other records still depend on this one") {
    // The sentence is the translated code; the list of what depends on it comes from the dependency check.
    super("HAS_DEPENDENCIES", message, { expose: false });
  }
}

export class RateLimitedError extends AppError {
  constructor(message = "Too many requests") {
    super("RATE_LIMITED", message);
  }
}

/** An upstream system refused the data. Its reason is useful to the user, so it is shown. */
export class UpstreamRejectedError extends AppError {
  constructor(message: string, fieldErrors?: Record<string, string[]>) {
    super("UPSTREAM_REJECTED", message, { fieldErrors });
  }
}

export class UpstreamUnavailableError extends AppError {
  constructor(message: string, cause?: unknown, metadata?: Record<string, unknown>) {
    super("UPSTREAM_UNAVAILABLE", message, { cause, metadata });
  }
}

/** An upstream answered with data that does not match our schema (response validation failed). */
export class UpstreamBadResponseError extends AppError {
  constructor(message: string, metadata?: Record<string, unknown>, cause?: unknown) {
    super("UPSTREAM_BAD_RESPONSE", message, { metadata, cause });
  }
}

export class InternalError extends AppError {
  constructor(message = "Internal error", cause?: unknown) {
    super("INTERNAL", message, { cause });
  }
}

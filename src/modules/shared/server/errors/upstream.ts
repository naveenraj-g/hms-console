import { codeFromUpstreamStatus } from "@/modules/shared/entities/errors";
import { AppError, UpstreamUnavailableError } from "./app-error";
import type { UpstreamFailure } from "./adapters/types";

/**
 * Builds the AppError for what an adapter understood from a failed answer.
 * Codes below 500 keep the upstream's reason (it may be shown to the user) and its field errors;
 * UPSTREAM_UNAVAILABLE keeps the reason for the log only (the AppError hides it from the browser).
 *
 * @param failure What the adapter parsed (code, detail, field errors).
 * @param status  HTTP status of the answer.
 * @param context What was being called, e.g. "gateway.CreateOrganization".
 * @param metadata Log-only data kept on the error, e.g. the request id (it becomes the user-facing reference).
 */
export function appErrorFromFailure(
  failure: UpstreamFailure,
  status: number | undefined,
  context: string,
  metadata?: Record<string, unknown>,
): AppError {
  const answered = `${context} answered ${status ?? "no status"}`;

  if (failure.code === "UPSTREAM_UNAVAILABLE") {
    return new UpstreamUnavailableError(`${answered}: ${failure.detail ?? "no detail"}`, undefined, metadata);
  }

  // Only a reason that came from the upstream may be shown to the user. When there is none (the answer only
  // named fields), the message is our own context string for the log, so it must not be exposed as `detail`.
  return new AppError(failure.code, failure.detail ?? answered, {
    expose: failure.detail !== undefined,
    fieldErrors: failure.fieldErrors,
    metadata,
  });
}

/**
 * The error for an HTTP status and a plain reason. Kept for callers that have no body to parse;
 * `upstreamFetch` uses an adapter and `appErrorFromFailure` instead.
 */
export function appErrorFromUpstream(status: number | undefined, detail: string, context: string): AppError {
  return appErrorFromFailure({ code: codeFromUpstreamStatus(status), detail }, status, context);
}

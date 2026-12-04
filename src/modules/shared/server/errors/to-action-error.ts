import "server-only";

import { randomUUID } from "node:crypto";
import { ZodError } from "zod";
import { issuesToFieldErrors, type ActionError } from "@/modules/shared/entities/errors";
import { logger } from "../logging/logger";
import { serializeError } from "../logging/redact";
import { AppError } from "./app-error";

/**
 * Turns anything thrown on the server into the `ActionError` the browser receives, and logs it once.
 *
 *  - `AppError`: its code, field errors and, when `expose` allows it, its message as `detail`.
 *    Below 500 it is an expected outcome (warning); 500 and up is an error.
 *  - a raw `ZodError`: a response from an upstream that did not match its schema (input errors never
 *    get here: the action client returns those as `validationErrors`). Code UPSTREAM_BAD_RESPONSE, no detail.
 *  - anything else: INTERNAL, no detail. The real error is only in the log.
 *
 * Every result carries a short `reference` that is also in the log line, so "something went wrong
 * (ref 3fa9c1d2)" can be traced. Navigation errors (redirect, notFound, ...) are rethrown by the action
 * client before this runs, so they never become toasts.
 */
export function toActionError(error: unknown, context: { action?: string } = {}): ActionError {
  // When the failing call carried a request id (the FHIR gateway round trip), that id IS the reference: it
  // is in this log AND in the gateway's and the FHIR server's logs.
  const requestId = error instanceof AppError && typeof error.metadata?.requestId === "string" ? error.metadata.requestId : undefined;
  const reference = (requestId ?? randomUUID()).slice(0, 8);

  if (error instanceof AppError) {
    logger[error.status >= 500 ? "error" : "warn"](`action failed: ${error.code}`, {
      ...context,
      reference,
      status: error.status,
      // No stack: the throwing code (withOperation, a guard) already logged it. Here we only record that
      // the browser was given this code, with its reference.
      error: serializeError(error, 0, error.status >= 500 && !error.cause),
      ...error.metadata,
    });
    return {
      code: error.code,
      ...(error.expose && { detail: error.message }),
      ...(error.fieldErrors && { fieldErrors: error.fieldErrors }),
      reference,
    };
  }

  if (error instanceof ZodError) {
    logger.error("action failed: response did not match its schema", {
      ...context,
      reference,
      fields: Object.keys(issuesToFieldErrors(error.issues)),
      error: serializeError(error),
    });
    return { code: "UPSTREAM_BAD_RESPONSE", reference };
  }

  logger.error("action failed: unexpected error", { ...context, reference, error: serializeError(error) });
  return { code: "INTERNAL", reference };
}

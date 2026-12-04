import "server-only";

import { randomUUID } from "node:crypto";
import { unstable_rethrow } from "next/navigation";
import { AppError } from "../errors/app-error";
import { logger } from "./logger";
import { serializeError } from "./redact";

/**
 * Runs `fn` and logs it: `start` (debug), `done` (info, with duration) or `failed` (with duration
 * and the error), then rethrows. Replaces the start/success/error `logOperation` triple the old app
 * repeated in every service method.
 *
 * Expected failures (an AppError below 500: not found, validation, ...) are warnings; anything else
 * is an error. `context` goes to the log only: ids and counts, never records.
 *
 * @example
 *   return withOperation("fhir.Location.list", () => fetchPage(), { orgId });
 */
export async function withOperation<T>(name: string, fn: () => Promise<T>, context?: Record<string, unknown>): Promise<T> {
  const operationId = randomUUID();
  const started = Date.now();
  logger.debug(`start ${name}`, { operation: name, operationId, ...context });

  try {
    const result = await fn();
    logger.info(`done ${name}`, {
      operation: name,
      operationId,
      durationMs: Date.now() - started,
      ...(Array.isArray(result) && { count: result.length }),
      ...context,
    });
    return result;
  } catch (error) {
    // redirect(), notFound(), forbidden() and unauthorized() travel as errors: let them through, not a failure.
    unstable_rethrow(error);
    const expected = error instanceof AppError && error.status < 500;
    logger[expected ? "warn" : "error"](`failed ${name}`, {
      operation: name,
      operationId,
      durationMs: Date.now() - started,
      error: serializeError(error),
      ...context,
    });
    throw error;
  }
}

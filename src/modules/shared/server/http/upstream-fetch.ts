import "server-only";

import type { z } from "zod";
import { issuesToFieldErrors } from "@/modules/shared/entities/errors";
import { UpstreamBadResponseError, UpstreamUnavailableError } from "../errors/app-error";
import { fhirErrorAdapter } from "../errors/adapters/fhir";
import type { UpstreamErrorAdapter } from "../errors/adapters/types";
import { appErrorFromFailure } from "../errors/upstream";
import { withOperation } from "../logging/with-operation";

export interface UpstreamFetchOptions<S extends z.ZodType | undefined> {
  /** Service and operation, used in logs and error text: "fhir-gql", "Location.create". */
  service: string;
  operation: string;
  url: string | URL;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Sent as a JSON body. */
  json?: unknown;
  /** Query string values; undefined ones are left out. */
  query?: Record<string, string | number | boolean | undefined>;
  /** Bearer token for the upstream (for example the user's IAM access token). */
  token?: string;
  headers?: Record<string, string>;
  /** Default 10 s, the same as the old app's axios clients. */
  timeoutMs?: number;
  /** Validates the JSON body of a successful answer. Omit for answers with no body (204, deletes). */
  schema?: S;
  /**
   * How this upstream describes failures. Default: the FHIR adapter (OperationOutcome, fhir-gql).
   * Pass `fhirErrorAdapter({ fieldMap })` to put field errors on form fields, or another adapter for a
   * different system (`problemJsonAdapter()`, or your own).
   */
  errors?: UpstreamErrorAdapter;
  /** Extra log context: ids and counts only, never records. */
  logContext?: Record<string, unknown>;
}

type Result<S extends z.ZodType | undefined> = S extends z.ZodType ? z.output<S> : undefined;

/**
 * One way to call an upstream HTTP service (the FHIR gateway) from server code. It does what the old
 * app repeated in every service method:
 *  - adds the token, a timeout and `cache: "no-store"` (the data is per user and always fresh);
 *  - turns a failed answer into an `AppError` with the right code, using the upstream's error adapter
 *    (default: FHIR, which reads OperationOutcome issues into field errors and Pydantic bodies too);
 *  - turns a network failure or timeout into `UPSTREAM_UNAVAILABLE`;
 *  - validates the answer with the given Zod schema; a mismatch is `UPSTREAM_BAD_RESPONSE` (the user
 *    sees a generic message; the log lists where the data was wrong, not the data);
 *  - logs start, success and failure with timings (`withOperation`).
 */
export async function upstreamFetch<S extends z.ZodType | undefined = undefined>(
  options: UpstreamFetchOptions<S>,
): Promise<Result<S>> {
  const { service, operation, schema } = options;
  const name = `${service}.${operation}`;

  return withOperation(
    name,
    async () => {
      const url = new URL(options.url);
      for (const [key, value] of Object.entries(options.query ?? {})) {
        if (value !== undefined) url.searchParams.set(key, String(value));
      }

      let response: Response;
      try {
        response = await fetch(url, {
          method: options.method ?? (options.json === undefined ? "GET" : "POST"),
          headers: {
            accept: "application/json",
            ...(options.json !== undefined && { "content-type": "application/json" }),
            ...(options.token && { authorization: `Bearer ${options.token}` }),
            ...options.headers,
          },
          body: options.json === undefined ? undefined : JSON.stringify(options.json),
          cache: "no-store",
          signal: AbortSignal.timeout(options.timeoutMs ?? 10_000),
        });
      } catch (error) {
        const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
        throw new UpstreamUnavailableError(`${name} ${timedOut ? "timed out" : "could not be reached"}`, error);
      }

      const text = await response.text();
      const body = parseJson(text);

      if (!response.ok) {
        const adapter = options.errors ?? fhirErrorAdapter();
        const failure = adapter.parse({ status: response.status, statusText: response.statusText, body, text });
        throw appErrorFromFailure(failure, response.status, name);
      }
      if (!schema) return undefined as Result<S>;

      const parsed = await schema.safeParseAsync(body);
      if (!parsed.success) {
        throw new UpstreamBadResponseError(`${name} returned data in an unexpected shape`, {
          fields: Object.keys(issuesToFieldErrors(parsed.error.issues)),
        }, parsed.error);
      }
      return parsed.data as Result<S>;
    },
    options.logContext,
  );
}

function parseJson(text: string): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

import "server-only";

import type { z } from "zod";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { issuesToFieldErrors } from "@/modules/shared/entities";
import { InternalError, UpstreamBadResponseError, UpstreamUnavailableError } from "../errors/app-error";
import { fhirErrorAdapter } from "../errors/adapters/fhir";
import { failureFromGraphQLErrors, type GraphQLErrorEntry } from "../errors/adapters/graphql";
import type { FieldMapOptions } from "../errors/adapters/types";
import { appErrorFromFailure } from "../errors/upstream";
import { withOperation } from "../logging/with-operation";

/** One GraphQL operation: the document, its variables, and the schema its `data` must match. */
export interface GraphQLOperation<TData> {
  /** Operation name: used in logs, error text and the GraphQL `operationName`. */
  name: string;
  query: string;
  variables?: Record<string, unknown>;
  /** Validates `data`. A mismatch is UPSTREAM_BAD_RESPONSE (the user sees a generic message). */
  schema: z.ZodType<TData>;
}

export interface ExecuteOptions extends FieldMapOptions {
  /** Default 15 s. */
  timeoutMs?: number;
}

/** The port services depend on. Tests pass a fake; the container binds the real one. */
export interface GraphQLClient {
  execute<TData>(operation: GraphQLOperation<TData>, actor: Actor, options?: ExecuteOptions): Promise<TData>;
}

interface GraphQLResponse {
  data?: unknown;
  errors?: GraphQLErrorEntry[];
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/**
 * Calls the FHIR gateway (`FHIR_GRAPHQL_URL`) for the given actor. One place does what every service
 * method used to repeat:
 *  - sends the actor's JWT as the Bearer token and the request id as `X-Request-ID`, so the same id is in
 *    this app's log, the gateway's and the FHIR server's (it also becomes the user-facing reference);
 *  - applies a timeout and `no-store` (the data is per user and always fresh);
 *  - turns HTTP-level failures (401 bad token, 429 rate limit, 5xx) and GraphQL `errors` into `AppError`s
 *    with the right code, field errors and detail (see errors/adapters);
 *  - validates `data` with the operation's Zod schema;
 *  - logs the call with its duration (never the variables or the data: they are patient records).
 * Any entry in `errors` fails the operation, even when `data` is partly present.
 */
export function createGraphQLClient(): GraphQLClient {
  return {
    execute<TData>(operation: GraphQLOperation<TData>, actor: Actor, options: ExecuteOptions = {}) {
      const name = `gateway.${operation.name}`;
      const metadata = { requestId: actor.requestId, operation: operation.name };

      return withOperation(
        name,
        async () => {
          const url = process.env.FHIR_GRAPHQL_URL;
          if (!url) throw new InternalError("FHIR_GRAPHQL_URL is not configured");

          let response: Response;
          try {
            response = await fetch(url, {
              method: "POST",
              headers: {
                "content-type": "application/json",
                accept: "application/json",
                authorization: `Bearer ${actor.token}`,
                "x-request-id": actor.requestId,
              },
              body: JSON.stringify({ query: operation.query, variables: operation.variables, operationName: operation.name }),
              cache: "no-store",
              signal: AbortSignal.timeout(options.timeoutMs ?? 15_000),
            });
          } catch (error) {
            const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
            throw new UpstreamUnavailableError(`${name} ${timedOut ? "timed out" : "could not be reached"}`, error, metadata);
          }

          const text = await response.text();
          const body = parseJson(text);

          // HTTP-level failure: before GraphQL ran (bad token, rate limit) or the gateway itself failed.
          if (!response.ok) {
            const failure = fhirErrorAdapter(options).parse({ status: response.status, statusText: response.statusText, body, text });
            throw appErrorFromFailure(failure, response.status, name, metadata);
          }

          const result = (isObject(body) ? body : {}) as GraphQLResponse;
          if (result.errors?.length) {
            const { status, ...failure } = failureFromGraphQLErrors(result.errors, options);
            // A summary for the log, to see what the gateway really said: the first message (capped) and which
            // extension keys came with it. Never the extension values: they can echo submitted data.
            const first = result.errors[0];
            const upstream = {
              errorCount: result.errors.length,
              message: typeof first?.message === "string" ? first.message.slice(0, 200) : undefined,
              extensionKeys: Object.keys(first?.extensions ?? {}),
            };
            throw appErrorFromFailure(failure, status, name, { ...metadata, upstream });
          }

          const parsed = await operation.schema.safeParseAsync(result.data);
          if (!parsed.success) {
            throw new UpstreamBadResponseError(
              `${name} returned data in an unexpected shape`,
              { ...metadata, fields: Object.keys(issuesToFieldErrors(parsed.error.issues)) },
              parsed.error,
            );
          }
          return parsed.data;
        },
        { requestId: actor.requestId },
      );
    },
  };
}

function parseJson(text: string): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** The one client the app uses. Stateless, so one instance serves every request. */
export const graphQLClient: GraphQLClient = createGraphQLClient();

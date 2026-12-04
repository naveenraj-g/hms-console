import { codeFromUpstreamStatus, encodeMessageKey, type ErrorCode } from "@/modules/shared/entities";
import { toFormPath } from "./field-path";
import { failureFromIssues, failureFromPydantic, parseOperationOutcome } from "./fhir";
import type { FieldMapOptions, UpstreamFailure } from "./types";

/** One entry of a GraphQL response's `errors` array. */
export interface GraphQLErrorEntry {
  message?: string;
  path?: unknown[];
  extensions?: Record<string, unknown>;
}


const MAX_TEXT = 200;

/** `extensions.code` as an HTTP status: the gateway sends the status as a number (404, 422, ...). */
function statusOf(error: GraphQLErrorEntry): number | undefined {
  const code = error.extensions?.code;
  if (typeof code === "number") return code;
  if (typeof code === "string" && /^\d{3}$/.test(code)) return Number(code);
  return undefined;
}

/**
 * The message text, when it is something a person can read. The gateway's own placeholder for an
 * unexpected failure ("Unexpected error.") and the Python list it prints when it flattens several FHIR
 * issues (`[{'field': ...}]`) are not, so they are dropped.
 */
function readableMessage(message: string | undefined): string | undefined {
  const text = message?.trim();
  if (!text || /^unexpected error\.?$/i.test(text) || /^\[\s*[{(]/.test(text)) return undefined;
  return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…` : text;
}

/**
 * The gateway flattens several FHIR issues (or any issue naming a field) into a Python list printed as text:
 * `[{'field': 'Organization.address[0].state', 'message': 'value cannot be empty'}, ...]`. Until the gateway
 * keeps the OperationOutcome whole (`extensions.operationOutcome`), this reads exactly that shape and nothing
 * else: every entry must have the two keys, `field` and `message`, as quoted strings or None. Anything that
 * does not match completely returns undefined (the message is then not shown at all).
 */
// A Python string literal: 'single' or "double" quoted with backslash escapes, or None.
const PY_STRING = String.raw`(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|None)`;
const ENTRY = new RegExp(String.raw`\{'field': ${PY_STRING}, 'message': ${PY_STRING}\}`, "g");
const WHOLE_LIST = /^\[\s*\{'field': [\s\S]*\}\s*\]$/;

export function parseFlattenedIssues(message: string | undefined): { field?: string; message?: string }[] | undefined {
  const text = message?.trim();
  if (!text || !WHOLE_LIST.test(text)) return undefined;

  const unescape = (value: string | undefined) => value?.replace(/\\(['"\\])/g, "$1");
  const entries = [...text.matchAll(ENTRY)].map((match) => ({
    field: unescape(match[1] ?? match[2]),
    message: unescape(match[3] ?? match[4]),
  }));
  // The entries must account for the whole text: a partial match could be something else entirely.
  const rest = text.replace(ENTRY, "").replace(/[\s,[\]]/g, "");
  return entries.length > 0 && rest === "" ? entries : undefined;
}

/** Field errors and general detail from the flattened entries (see `parseFlattenedIssues`). */
function failureFromFlattened(entries: { field?: string; message?: string }[], { fieldMap }: FieldMapOptions): UpstreamFailure {
  const fieldErrors: Record<string, string[]> = {};
  const general: string[] = [];

  for (const { field, message } of entries) {
    const text = message?.slice(0, MAX_TEXT);
    const path = field ? toFormPath(field, fieldMap) : undefined;
    if (path) {
      // Only the server's wording survives the flattening, so the issue type is guessed from it.
      const key = text && /empty|required|missing/i.test(text) ? "fhir.required" : "fhir.invalid";
      (fieldErrors[path] ??= []).push(encodeMessageKey(key, text ? { text } : undefined));
    } else if (text) {
      general.push(text);
    }
  }

  const detail = [...new Set(general)].join("; ");
  return {
    code: "UPSTREAM_REJECTED",
    ...(detail && { detail: detail.slice(0, MAX_TEXT) }),
    ...(Object.keys(fieldErrors).length > 0 && { fieldErrors }),
  };
}

/**
 * Turns a GraphQL response's `errors` into one failure, understanding what the FHIR gateway sends:
 *  - `extensions.code`: the HTTP status of the failure (number). Without it the failure is treated as the
 *    gateway being unavailable, and its text stays out of the UI;
 *  - `extensions.operationOutcome`: the FHIR OperationOutcome kept whole (issue types, field paths);
 *  - `extensions.errors`: the gateway's own input validation (Pydantic: `[{ loc, msg, type }]`);
 *  - otherwise `message`, a plain sentence (a single FHIR issue arrives as just its diagnostics).
 * The first error that carries a status is the one that decides the code.
 */
export function failureFromGraphQLErrors(
  errors: readonly GraphQLErrorEntry[],
  options: FieldMapOptions = {},
): UpstreamFailure & { status?: number } {
  const primary = errors.find((error) => statusOf(error) !== undefined) ?? errors[0] ?? {};
  const status = statusOf(primary);
  const base: ErrorCode = status === undefined ? "UPSTREAM_UNAVAILABLE" : codeFromUpstreamStatus(status);

  const outcome = parseOperationOutcome(primary.extensions?.operationOutcome);
  const pydantic = Array.isArray(primary.extensions?.errors) ? primary.extensions.errors : undefined;

  let structured: UpstreamFailure | undefined;
  const flattened = parseFlattenedIssues(primary.message);
  if (outcome) structured = failureFromIssues(outcome, options);
  else if (pydantic) structured = failureFromPydantic(pydantic, options);
  else if (flattened) structured = failureFromFlattened(flattened, options);

  const detail = structured?.detail ?? (structured?.fieldErrors ? undefined : readableMessage(primary.message));
  return {
    // 400 and 422 are "rejected by status"; the issue types inside may say more precisely what kind.
    code: base === "UPSTREAM_REJECTED" && structured ? structured.code : base,
    ...(detail && { detail }),
    ...(structured?.fieldErrors && base === "UPSTREAM_REJECTED" && { fieldErrors: structured.fieldErrors }),
    ...(status !== undefined && { status }),
  };
}


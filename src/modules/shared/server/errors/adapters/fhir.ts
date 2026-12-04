import { encodeMessageKey, type ErrorCode, codeFromUpstreamStatus } from "@/modules/shared/entities";
import { toFormPath } from "./field-path";
import type { FieldMapOptions, UpstreamAnswer, UpstreamErrorAdapter, UpstreamFailure } from "./types";

/**
 * FHIR R4 `OperationOutcome`: the standard way a FHIR server says what went wrong. Each `issue` has
 * a `severity`, a `code` (the issue type), optional human text (`details.text` or `diagnostics`) and
 * the element it concerns (`expression`, a FHIRPath like "Location.address.city").
 * https://hl7.org/fhir/R4/operationoutcome.html
 */
interface FhirIssue {
  severity?: string;
  code: string;
  text?: string;
  paths: string[];
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const asString = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : undefined);

/** Longest piece of server text we pass on: it can echo submitted data, and a toast is not a log. */
const MAX_TEXT = 200;
const cap = (text: string) => (text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…` : text);

/** Issue types (OperationOutcome issue-type value set) that mean something other than "rejected data". */
const CODE_BY_ISSUE: Record<string, ErrorCode> = {
  "not-found": "NOT_FOUND",
  deleted: "NOT_FOUND",
  duplicate: "CONFLICT",
  "multiple-matches": "CONFLICT",
  conflict: "CONFLICT",
  "lock-error": "CONFLICT",
  forbidden: "FORBIDDEN",
  security: "FORBIDDEN",
  suppressed: "FORBIDDEN",
  login: "UNAUTHENTICATED",
  expired: "UNAUTHENTICATED",
  throttled: "RATE_LIMITED",
  timeout: "UPSTREAM_UNAVAILABLE",
  transient: "UPSTREAM_UNAVAILABLE",
  "no-store": "UPSTREAM_UNAVAILABLE",
  exception: "UPSTREAM_UNAVAILABLE",
  "too-costly": "UPSTREAM_UNAVAILABLE",
};

/** Sentence (under `errors.fhir.*`) for an issue type, shown on the field the issue is about. */
const MESSAGE_BY_ISSUE: Record<string, string> = {
  required: "fhir.required",
  invalid: "fhir.invalid",
  structure: "fhir.invalid",
  value: "fhir.invalid",
  invariant: "fhir.invalid",
  "code-invalid": "fhir.invalid",
  extension: "fhir.invalid",
  "too-long": "fhir.tooLong",
  "not-supported": "fhir.notSupported",
  duplicate: "fhir.duplicate",
  "multiple-matches": "fhir.duplicate",
  conflict: "fhir.conflict",
  "lock-error": "fhir.conflict",
  "not-found": "fhir.notFound",
  deleted: "fhir.notFound",
  forbidden: "fhir.forbidden",
  security: "fhir.forbidden",
  "business-rule": "fhir.rule",
  processing: "fhir.rule",
};

/** When an outcome has several kinds of issue, the most fundamental one decides the error code. */
const PRECEDENCE: readonly ErrorCode[] = [
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMITED",
  "UPSTREAM_REJECTED",
  "UPSTREAM_UNAVAILABLE",
];

/** The issues of an OperationOutcome, or null when `value` is not one. */
export function parseOperationOutcome(value: unknown): FhirIssue[] | null {
  if (!isRecord(value) || value.resourceType !== "OperationOutcome" || !Array.isArray(value.issue)) return null;

  return value.issue.flatMap((raw: unknown): FhirIssue[] => {
    if (!isRecord(raw)) return [];
    const details = isRecord(raw.details) ? raw.details : undefined;
    const coding = Array.isArray(details?.coding) ? details.coding.find(isRecord) : undefined;
    // `details` is the human-readable form of the code; `diagnostics` is extra technical text.
    const text = asString(details?.text) ?? asString(coding?.display) ?? asString(raw.diagnostics);
    const expressions = Array.isArray(raw.expression) ? raw.expression : Array.isArray(raw.location) ? raw.location : [];
    return [
      {
        severity: asString(raw.severity),
        code: asString(raw.code) ?? "unknown",
        text: text ? cap(text) : undefined,
        paths: expressions.filter((e): e is string => typeof e === "string"),
      },
    ];
  });
}

/**
 * Turns OperationOutcome issues into one failure:
 *  - issues of severity warning or information are ignored (unless nothing else is left);
 *  - the error code comes from the most fundamental issue type (PRECEDENCE);
 *  - an issue that names an element becomes a field error on the matching form field, with a translated
 *    sentence for its type (`fhir.required`, ...) and the server's own text added as a note;
 *  - the rest (no element, or an element with no form field) becomes `detail`.
 */
export function failureFromIssues(issues: readonly FhirIssue[], { fieldMap }: FieldMapOptions = {}): UpstreamFailure {
  const serious = issues.filter((issue) => issue.severity === undefined || issue.severity === "error" || issue.severity === "fatal");
  const relevant = serious.length > 0 ? serious : issues;

  const codes = relevant.map((issue) => CODE_BY_ISSUE[issue.code] ?? "UPSTREAM_REJECTED");
  const code = PRECEDENCE.find((candidate) => codes.includes(candidate)) ?? "UPSTREAM_REJECTED";

  const fieldErrors: Record<string, string[]> = {};
  const general: string[] = [];

  for (const issue of relevant) {
    const path = issue.paths.map((p) => toFormPath(p, fieldMap)).find((p): p is string => p !== undefined);
    if (path) {
      const key = MESSAGE_BY_ISSUE[issue.code] ?? "fhir.other";
      (fieldErrors[path] ??= []).push(encodeMessageKey(key, issue.text ? { text: issue.text } : undefined));
    } else if (issue.text) {
      general.push(issue.text);
    }
  }

  const detail = [...new Set(general)].join("; ");
  return {
    code,
    ...(detail && { detail: cap(detail) }),
    ...(Object.keys(fieldErrors).length > 0 && { fieldErrors }),
  };
}

/** Pydantic v2 validation errors from the fhir-gql gateway (FastAPI 422): `[{ loc, msg, type }]`. */
export function failureFromPydantic(detail: unknown[], { fieldMap }: FieldMapOptions = {}): UpstreamFailure {
  const fieldErrors: Record<string, string[]> = {};
  const general: string[] = [];

  for (const item of detail) {
    if (!isRecord(item)) continue;
    const msg = asString(item.msg);
    const loc = Array.isArray(item.loc) ? item.loc.map(String).filter((part) => part !== "body" && part !== "query") : [];
    const path = loc.length > 0 ? toFormPath(loc.join("."), fieldMap) : undefined;
    if (path) {
      const key = item.type === "missing" ? "fhir.required" : "fhir.invalid";
      (fieldErrors[path] ??= []).push(encodeMessageKey(key, key === "fhir.invalid" && msg ? { text: cap(msg) } : undefined));
    } else if (msg) {
      general.push(cap(msg));
    }
  }

  const text = [...new Set(general)].join("; ");
  return {
    code: "UPSTREAM_REJECTED",
    ...(text && { detail: text }),
    ...(Object.keys(fieldErrors).length > 0 && { fieldErrors }),
  };
}

/**
 * Adapter for a FHIR server and the fhir-gql gateway in front of it. It understands:
 *  1. a bare OperationOutcome body;
 *  2. fhir-gql's wrapper `{ detail }` where detail is an OperationOutcome encoded as a string, a
 *     Pydantic validation array, or plain text;
 *  3. anything else (an HTML error page, an empty body): the status line is the reason.
 *
 * The HTTP status decides the error code for 401, 403, 404, 409, 429 and 5xx. For 400 and 422 the issue
 * types inside the OperationOutcome refine it (a duplicate, a missing value, ...).
 */
export function fhirErrorAdapter(options: FieldMapOptions = {}): UpstreamErrorAdapter {
  return {
    name: "fhir",
    parse({ status, statusText, body, text }: UpstreamAnswer): UpstreamFailure {
      let failure: UpstreamFailure | undefined;

      const direct = parseOperationOutcome(body);
      if (direct) {
        failure = failureFromIssues(direct, options);
      } else if (isRecord(body) && Array.isArray(body.detail)) {
        failure = failureFromPydantic(body.detail, options);
      } else if (isRecord(body) && typeof body.detail === "string") {
        const embedded = safeJson(body.detail);
        const issues = parseOperationOutcome(embedded);
        if (issues) failure = failureFromIssues(issues, options);
        else if (Array.isArray(embedded)) failure = failureFromPydantic(embedded, options);
        else failure = { code: "UPSTREAM_REJECTED", detail: cap(body.detail) };
      }

      const base = codeFromUpstreamStatus(status);
      // The status line is only a fallback reason: when the issues already name fields, it would be noise.
      const reason = failure?.detail ?? (failure?.fieldErrors ? undefined : asString(statusText) ?? cap(text.trim()));
      return {
        // 400/422 are "rejected" by status; the issues may say more precisely what kind.
        code: base === "UPSTREAM_REJECTED" && failure ? failure.code : base,
        ...(reason && { detail: reason }),
        ...(failure?.fieldErrors && base === "UPSTREAM_REJECTED" && { fieldErrors: failure.fieldErrors }),
      };
    },
  };
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

import type { ErrorCode } from "@/modules/shared/entities/errors";

/** What an adapter understood from a failed answer of an upstream system. */
export interface UpstreamFailure {
  code: ErrorCode;
  /** Readable text for the user that is NOT tied to one field (shown as given, not translated). */
  detail?: string;
  /** Field errors keyed by form field path; messages are message keys (`fhir.required`) or plain text. */
  fieldErrors?: Record<string, string[]>;
}

export interface UpstreamAnswer {
  status: number;
  statusText: string;
  /** The parsed JSON body, or undefined when it was empty or not JSON. */
  body: unknown;
  /** The body as text (for plain-text and HTML error pages). */
  text: string;
}

/**
 * Knows how ONE kind of upstream system describes its failures. `upstreamFetch` takes an adapter, so
 * a new system (a lab gateway, a payment API, IAM) only needs its own adapter; services, actions and
 * the UI do not change. All adapters answer in the same vocabulary: an ErrorCode, optional field
 * errors and optional detail.
 */
export interface UpstreamErrorAdapter {
  name: string;
  parse(answer: UpstreamAnswer): UpstreamFailure;
}

/** Options for adapters that map the upstream's field paths onto form fields. */
export interface FieldMapOptions {
  /**
   * Maps an upstream field path to a form field path. Keys are upstream paths without the resource type
   * and with list indexes as `*` or numbers; `*` in the value is replaced by the index from the key:
   *
   *   { "address.city": "address_city", "name.*.family": "names.*.family" }
   *
   * When given, errors for paths NOT listed are shown as general detail above the form instead of on a
   * field, so a message never lands on a field that does not exist. When omitted, paths are used as they are.
   */
  fieldMap?: Record<string, string>;
}

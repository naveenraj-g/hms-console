import type { ErrorCode } from "./codes";

/**
 * The error a failed server action returns to the browser (`result.serverError`). Plain,
 * JSON-serializable data: it crosses the server/client boundary.
 */
export interface ActionError {
  code: ErrorCode;
  /**
   * Readable text from an upstream system (for example the FHIR server's reason). Present only when
   * it is safe to show. Not translated: the UI shows the translated `code` message and this as detail.
   */
  detail?: string;
  /** Field errors keyed by dotted path ("address.0.line"), same keys react-hook-form uses. */
  fieldErrors?: Record<string, string[]>;
  /** Short id that is also in the server log, so support can find what happened. */
  reference?: string;
}

/** The part of a Zod issue we need, so this file needs no Zod import. */
export interface IssueLike {
  path: readonly PropertyKey[];
  message: string;
}

/**
 * Groups issue messages by dotted path: `[{ path: ["address", 0, "line"], message: "x" }]` becomes
 * `{ "address.0.line": ["x"] }`. Unlike Zod's `flatten()` (deprecated in Zod 4) this keeps nested
 * paths, so errors in array rows land on the right field. Issues without a path go under "".
 */
export function issuesToFieldErrors(issues: readonly IssueLike[]): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".");
    (result[key] ??= []).push(issue.message);
  }
  return result;
}

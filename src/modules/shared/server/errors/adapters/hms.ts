import { codeFromUpstreamStatus } from "@/modules/shared/entities";
import type { UpstreamAnswer, UpstreamErrorAdapter, UpstreamFailure } from "./types";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const asString = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : undefined);
const MAX_TEXT = 300;
const cap = (text: string) => (text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…` : text);

/**
 * Adapter for the HMS server (`hms-server`), whose every error is
 * `{ "error": { "code", "message", "details": [{ "field"?, "message" }] }, "request_id" }`. Its messages for 4xx answers are
 * written for people ("Say why the note is being amended"), and `details` carries reasons from a system behind it (the FHIR
 * server's, for a refused record), so both are kept as the detail; a 5xx answer keeps nothing for the user.
 */
export function hmsErrorAdapter(): UpstreamErrorAdapter {
  return {
    name: "hms",
    parse({ status, body }: UpstreamAnswer): UpstreamFailure {
      const code = codeFromUpstreamStatus(status);
      const error = isRecord(body) && isRecord(body.error) ? body.error : {};
      const reasons = Array.isArray(error.details)
        ? error.details.map((item) => (isRecord(item) ? asString(item.message) : undefined)).filter((text): text is string => Boolean(text))
        : [];
      // A 5xx keeps the reason for the log only (appErrorFromFailure does not show it for UPSTREAM_UNAVAILABLE).
      const detail = [asString(error.message), ...reasons.slice(0, 3)].filter(Boolean).join(": ");
      return { code, ...(detail && { detail: cap(detail) }) };
    },
  };
}

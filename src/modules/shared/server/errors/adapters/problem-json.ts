import { codeFromUpstreamStatus } from "@/modules/shared/entities";
import { toFormPath } from "./field-path";
import type { FieldMapOptions, UpstreamAnswer, UpstreamErrorAdapter, UpstreamFailure } from "./types";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const asString = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : undefined);
const MAX_TEXT = 200;
const cap = (text: string) => (text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…` : text);

/**
 * Adapter for ordinary JSON APIs: RFC 9457 "problem details" (`title`, `detail`, `errors`) and the common
 * `{ message }` / `{ error }` shapes. Field errors can be `{ errors: { field: ["msg"] } }` or
 * `{ errors: [{ field | path | pointer, message }] }`. Use it as the starting point for a new system, and
 * write a dedicated adapter when its errors have their own structure.
 */
export function problemJsonAdapter(options: FieldMapOptions = {}): UpstreamErrorAdapter {
  return {
    name: "problem-json",
    parse({ status, statusText, body, text }: UpstreamAnswer): UpstreamFailure {
      const record = isRecord(body) ? body : {};
      const detail =
        asString(record.detail) ?? asString(record.message) ?? asString(record.error) ?? asString(record.title) ?? asString(statusText) ?? cap(text.trim());

      const fieldErrors: Record<string, string[]> = {};
      const add = (rawPath: string | undefined, message: string | undefined) => {
        if (!rawPath || !message) return;
        const path = toFormPath(rawPath.replace(/^#?\//, "").replace(/\//g, "."), options.fieldMap);
        if (path) (fieldErrors[path] ??= []).push(cap(message));
      };

      // An array is also an object in JavaScript, so it must be checked first.
      if (Array.isArray(record.errors)) {
        for (const item of record.errors) {
          if (!isRecord(item)) continue;
          add(asString(item.field) ?? asString(item.path) ?? asString(item.pointer), asString(item.message) ?? asString(item.detail));
        }
      } else if (isRecord(record.errors)) {
        for (const [field, value] of Object.entries(record.errors)) {
          for (const message of Array.isArray(value) ? value : [value]) add(field, asString(message));
        }
      }

      return {
        code: codeFromUpstreamStatus(status),
        ...(detail && { detail: cap(detail) }),
        ...(Object.keys(fieldErrors).length > 0 && { fieldErrors }),
      };
    },
  };
}

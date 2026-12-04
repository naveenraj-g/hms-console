/**
 * Messages as translation keys. Framework-free.
 *
 * Zod's own messages are English prose. Instead every validation message in this app is a KEY
 * (optionally with parameters): "validation.minLength|min=3". The same key is produced on the server
 * and in the browser, and the UI translates it at render time (`errors.validation.minLength` in
 * en, hi, ta). So messages follow the user's language wherever the validation ran, and a schema
 * can use a key as its own message: `z.string().min(1, "validation.required")`.
 */

/**
 * Message keys live under these prefixes of the `errors` messages: `validation.*` (what Zod
 * reports) and `fhir.*` (what a FHIR server's OperationOutcome reports, see server/errors/adapters).
 */
export const MESSAGE_KEY_PREFIXES = ["validation.", "fhir."] as const;

/** "validation.minLength", { min: 3 } -> "validation.minLength|min=3". */
export function encodeMessageKey(key: string, params?: Record<string, string | number>): string {
  const query = Object.entries(params ?? {})
    .map(([name, value]) => `${name}=${encodeURIComponent(String(value))}`)
    .join("&");
  return query ? `${key}|${query}` : key;
}

export interface DecodedMessageKey {
  /** Key under the `errors` namespace, e.g. "validation.minLength". */
  key: string;
  params: Record<string, string | number>;
}

/** The inverse of `encodeMessageKey`; null when `message` is plain text (show it as it is). */
export function decodeMessageKey(message: string): DecodedMessageKey | null {
  if (!MESSAGE_KEY_PREFIXES.some((prefix) => message.startsWith(prefix))) return null;
  const [key = "", query = ""] = message.split("|");
  const params: Record<string, string | number> = {};
  for (const pair of query.split("&").filter(Boolean)) {
    const [name = "", raw = ""] = pair.split("=");
    const value = decodeURIComponent(raw);
    params[name] = value !== "" && !Number.isNaN(Number(value)) ? Number(value) : value;
  }
  return { key, params };
}

/** The Zod issue fields we read (Zod 4 issue shapes). */
export interface ValidationIssue {
  code: string;
  input?: unknown;
  origin?: string;
  minimum?: number | bigint;
  maximum?: number | bigint;
  format?: string;
}

/**
 * Maps a Zod issue to a validation message key, or undefined to keep Zod's default text (for
 * issue kinds we have no message for, and for `custom` issues that carry their own message).
 */
export function validationMessageForIssue(issue: ValidationIssue): string | undefined {
  const n = (value: number | bigint | undefined) => (value === undefined ? 0 : Number(value));

  switch (issue.code) {
    case "invalid_type":
      return issue.input === undefined || issue.input === null
        ? "validation.required"
        : encodeMessageKey("validation.invalidType");
    case "too_small":
      if (issue.origin === "string") {
        return n(issue.minimum) <= 1
          ? "validation.required"
          : encodeMessageKey("validation.minLength", { min: n(issue.minimum) });
      }
      if (issue.origin === "array" || issue.origin === "set") {
        return n(issue.minimum) <= 1
          ? "validation.required"
          : encodeMessageKey("validation.minItems", { min: n(issue.minimum) });
      }
      return encodeMessageKey("validation.min", { min: n(issue.minimum) });
    case "too_big":
      if (issue.origin === "string") return encodeMessageKey("validation.maxLength", { max: n(issue.maximum) });
      if (issue.origin === "array" || issue.origin === "set") {
        return encodeMessageKey("validation.maxItems", { max: n(issue.maximum) });
      }
      return encodeMessageKey("validation.max", { max: n(issue.maximum) });
    case "invalid_format":
      return issue.format === "email" ? "validation.email" : "validation.invalidFormat";
    case "invalid_value":
      return "validation.invalidOption";
    default:
      return undefined;
  }
}

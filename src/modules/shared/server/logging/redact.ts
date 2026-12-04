/**
 * Makes values safe to write to a log. Framework-free.
 *
 * Health data is sensitive: logs must say WHAT happened (operation, ids, counts, timings), not carry
 * records. So: values under secret-looking keys are hidden, long strings are cut, and depth and
 * array length are capped. Never pass whole patient records or request bodies as log context.
 */

const SECRET_KEY = /pass(word)?|secret|token|authorization|cookie|api[-_]?key|credential|session/i;
const MAX_DEPTH = 4;
const MAX_ARRAY = 20;
const MAX_STRING = 300;

export function redact(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") return value.length > MAX_STRING ? `${value.slice(0, MAX_STRING)}… (${value.length} chars)` : value;
  if (typeof value !== "object") return typeof value === "function" ? "[function]" : value;
  if (value instanceof Error) return serializeError(value);
  if (depth >= MAX_DEPTH) return "[truncated]";

  if (Array.isArray(value)) {
    const items = value.slice(0, MAX_ARRAY).map((item) => redact(item, depth + 1));
    return value.length > MAX_ARRAY ? [...items, `… ${value.length - MAX_ARRAY} more`] : items;
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, SECRET_KEY.test(key) ? "[redacted]" : redact(item, depth + 1)]),
  );
}

/**
 * Error properties are not enumerable, so they are copied out by hand. Includes the cause chain.
 * Messages are cut at 300 characters: an upstream's reason can echo record data, and a log line
 * should say what failed, not repeat what was submitted.
 */
export function serializeError(error: unknown, depth = 0, withStack = true): Record<string, unknown> | unknown {
  if (!(error instanceof Error)) return redact(error, depth + 1);
  const extra = error as Error & { code?: unknown; status?: unknown; issues?: unknown; cause?: unknown };
  return {
    name: error.name,
    message: error.message.length > MAX_STRING ? `${error.message.slice(0, MAX_STRING)}…` : error.message,
    ...(withStack && { stack: error.stack }),
    ...(extra.code !== undefined && { code: extra.code }),
    ...(extra.status !== undefined && { status: extra.status }),
    // Zod issues: where and which kind, never the rejected value.
    ...(Array.isArray(extra.issues) && {
      issues: extra.issues.slice(0, MAX_ARRAY).map((issue: { path?: unknown; code?: unknown }) => ({ path: issue.path, code: issue.code })),
    }),
    ...(extra.cause !== undefined && depth < 3 && { cause: serializeError(extra.cause, depth + 1, withStack) }),
  };
}

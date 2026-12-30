/**
 * Where to send a user right after sign-in or sign-up. Framework-free, so it can be tested alone.
 *
 * IAM stores a redirect URL per user, organisation and role (for example a doctor lands on the
 * clinical console, a patient on the patient portal). After sign-in we ask IAM for the URL of the
 * user's active role and go there. The value comes from a database someone edits, so it is treated
 * as untrusted: only a path inside this app, or an absolute URL from an explicit allowlist, is used.
 */

/**
 * Parts of THIS app a user may land on. IAM keeps one redirect URL per user, organisation and role,
 * shared by every app that signs in through it, so the URL may belong to another app (the old
 * DrGodly app uses /bezs/...) and would be a 404 here. A path from IAM is only used when it is
 * inside one of these areas. Add an entry when a hospital module gets its own area (e.g. "/pharmacy").
 */
export const LANDING_PREFIXES: readonly string[] = ["/console", "/administration", "/front-office", "/practitioner", "/laboratory", "/nurse", "/billing", "/pharmacy", "/inpatient"];

/** Used when IAM has no redirect URL for the user's role, or IAM cannot be reached. */
export const DEFAULT_POST_LOGIN_PATH = "/console";

/**
 * Landing page per IAM role when IAM itself has no redirect URL for it. Keys are IAM role names
 * (`activeRole`). Anything not listed uses `DEFAULT_POST_LOGIN_PATH`.
 */
export const FALLBACK_PATH_BY_ROLE: Readonly<Record<string, string>> = {
  // Front desk staff start at the patients list (their IAM redirect URL, when set, wins).
  // Doctors start at today's appointments.
  "practitioner-doctor": "/practitioner/appointments",
  "laboratory-technician": "/laboratory/pathology",
  nurse: "/nurse/outpatient",
  "inpatient-coordinator": "/inpatient/admissions",
  "billing-cashier": "/billing/lab-orders",
  "pharmacy-pharmacist": "/pharmacy/patients",
  "front-office-outpatient": "/front-office/patients",
  "front-office-inpatient": "/front-office/patients",
  // The role before it was split in two, for an IAM that has not renamed it yet.
  "front-office": "/front-office/patients",
};

// Control characters, whitespace and backslashes (browsers treat "\" like "/", which enables "/\evil.com").
const UNSAFE_CHARS = /[\u0000-\u001f\u007f\s\\]/;

export function parseAllowedOrigins(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
    .flatMap((origin) => {
      try {
        return [new URL(origin).origin];
      } catch {
        return [];
      }
    });
}

/**
 * Returns a same-app path (`/x?y#z`) or an allowlisted absolute URL, or null when `raw` is unsafe.
 * Rejects protocol-relative (`//host`), backslash and control-character tricks, `javascript:` etc.
 */
export function safeRedirectTarget(raw: string | null | undefined, allowedOrigins: readonly string[]): string | null {
  const value = raw?.trim();
  if (!value || UNSAFE_CHARS.test(value)) return null;

  if (value.startsWith("/")) {
    if (value.startsWith("//")) return null;
    const url = new URL(value, "http://same-app.invalid");
    return url.origin === "http://same-app.invalid" ? `${url.pathname}${url.search}${url.hash}` : null;
  }

  try {
    const url = new URL(value);
    const webUrl = url.protocol === "https:" || url.protocol === "http:";
    return webUrl && allowedOrigins.includes(url.origin) ? url.toString() : null;
  } catch {
    return null;
  }
}

export interface PostLoginInput {
  /** `activeRoleRedirectUrl` from IAM. */
  redirectUrl?: string | null;
  /** `activeRole` from IAM. */
  role?: string | null;
  /** Locale of the page the user signed in from. */
  locale: string;
  locales: readonly string[];
  allowedOrigins?: readonly string[];
  /** Defaults to `LANDING_PREFIXES`. */
  landingPrefixes?: readonly string[];
}

/** `path` starts with `prefix` at a segment boundary: "/console" matches "/console/x" and "/console?a=1", not "/consolexyz". */
const startsAt = (path: string, prefix: string) =>
  path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}?`) || path.startsWith(`${prefix}#`);

/** "/hi/console/x" -> "/console/x". */
function withoutLocale(path: string, locales: readonly string[]): string {
  const locale = locales.find((l) => startsAt(path, `/${l}`));
  return locale ? path.slice(locale.length + 1) || "/" : path;
}

const insideArea = (path: string, prefixes: readonly string[]) => prefixes.some((prefix) => startsAt(path, prefix));

/**
 * A path from IAM (a menu link) that this app really serves, without its locale prefix
 * ("/hi/console/x" -> "/console/x"), or null. Menus use this so a link meant for another app
 * (the old DrGodly app uses /bezs/...) never shows up as a dead entry.
 */
export function servedAppPath(
  raw: string | null | undefined,
  locales: readonly string[],
  landingPrefixes: readonly string[] = LANDING_PREFIXES,
): string | null {
  const safe = safeRedirectTarget(raw, []);
  if (!safe?.startsWith("/")) return null;
  const path = withoutLocale(safe, locales);
  return insideArea(path, landingPrefixes) ? path : null;
}

/** Final destination: an absolute allowlisted URL, or a path that always carries a locale. */
export function resolvePostLoginTarget({
  redirectUrl,
  role,
  locale,
  locales,
  allowedOrigins = [],
  landingPrefixes = LANDING_PREFIXES,
}: PostLoginInput): string {
  let fromIam = safeRedirectTarget(redirectUrl, allowedOrigins);
  // A path (not another app's absolute URL) must be somewhere this app actually serves.
  if (fromIam?.startsWith("/") && !insideArea(withoutLocale(fromIam, locales), landingPrefixes)) fromIam = null;
  const fromRole = role ? safeRedirectTarget(FALLBACK_PATH_BY_ROLE[role], []) : null;
  const target = fromIam ?? fromRole ?? DEFAULT_POST_LOGIN_PATH;

  // Another app: leave as it is.
  if (!target.startsWith("/")) return target;

  const hasLocale = locales.some((l) => startsAt(target, `/${l}`));
  return hasLocale ? target : `/${locale}${target === "/" ? "" : target}`;
}

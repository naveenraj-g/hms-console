import "server-only";

import { createHash } from "node:crypto";
import { cache } from "react";
import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { RateLimitedError, UnauthenticatedError } from "../errors/app-error";
import { logger } from "../logging";

const TOKEN_TIMEOUT_MS = 5000;

/** Cookies set by this app (Better Auth `cookiePrefix` in auth.ts). They belong to us, not to IAM. */
const OWN_COOKIE_PREFIX = "hms-console";

/** Keeps only the cookies that are not ours, so IAM's own session cookie is all that is forwarded. */
export function iamCookies(cookieHeader: string | null): string {
  return (cookieHeader ?? "")
    .split(";")
    .map((cookie) => cookie.trim())
    .filter((cookie) => cookie && !cookie.startsWith(OWN_COOKIE_PREFIX))
    .join("; ");
}

/**
 * Fetches IAM's `jwt()` plugin token for the user whose cookies are in `requestHeaders`, from IAM's
 * `/api/auth/token` (the same way the old app did it). Throws UNAUTHENTICATED when there is no IAM
 * session: the user must sign in again.
 */
export async function fetchIamJwt(requestHeaders: Headers): Promise<string> {
  const cookie = iamCookies(requestHeaders.get("cookie"));
  if (!cookie) {
    logger.warn("no IAM session cookie on the request, sign-in needed", { reason: "no-iam-cookie" });
    throw new UnauthenticatedError("No IAM session cookie");
  }

  // IAM rate-limits `/api/auth/token`, and every page, prefetch and quick back-and-forth would ask for a new
  // one. A token is reused until shortly before it expires; a new sign-in has a new cookie, so a new key.
  const key = createHash("sha256").update(cookie).digest("hex");
  const cached = tokenCache.get(key);
  if (cached && cached.expiresAt - TOKEN_REUSE_MARGIN_MS > Date.now()) return cached.token;

  const pending = inFlight.get(key);
  if (pending) return pending;
  const request = requestIamJwt(cookie)
    .then((token) => {
      rememberToken(key, token);
      return token;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, request);
  return request;
}

/** Tokens already issued, by a hash of the IAM cookie (never the cookie itself), in this server's memory. */
const tokenCache = new Map<string, { token: string; expiresAt: number }>();
const inFlight = new Map<string, Promise<string>>();
const TOKEN_REUSE_MARGIN_MS = 60_000;
const TOKEN_CACHE_MAX = 200;

function rememberToken(key: string, token: string) {
  let expiresAt = 0;
  try {
    const claims = decodeJwtClaims(token) as { exp?: number };
    if (typeof claims.exp === "number") expiresAt = claims.exp * 1000;
  } catch {
    // an unreadable token is simply not reused
  }
  if (expiresAt <= Date.now() + TOKEN_REUSE_MARGIN_MS) return;
  if (tokenCache.size >= TOKEN_CACHE_MAX) tokenCache.delete(tokenCache.keys().next().value as string);
  tokenCache.set(key, { token, expiresAt });
}

async function requestIamJwt(cookie: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(`${process.env.BETTER_AUTH_URL}/api/auth/token`, {
      headers: { cookie, accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(TOKEN_TIMEOUT_MS),
    });
  } catch (error) {
    // A prerender that is stopped by Next is not "IAM could not be reached".
    unstable_rethrow(error);
    logger.warn("IAM could not be reached for a token", { reason: "iam-unreachable" });
    throw new UnauthenticatedError(`IAM could not be reached for a token: ${error instanceof Error ? error.message : "unknown error"}`);
  }
  if (response.status === 429) {
    // Too many requests is not "signed out": do not send the user to the sign-in screen.
    logger.warn("IAM rate-limited the token request", { reason: "iam-rate-limited", status: 429 });
    throw new RateLimitedError();
  }
  if (!response.ok) {
    logger.warn("IAM refused to issue a token", { reason: "iam-refused", status: response.status });
    throw new UnauthenticatedError(`IAM refused to issue a token (${response.status})`);
  }

  const body = (await response.json().catch(() => ({}))) as { token?: string; jwt?: string };
  const token = body.token ?? body.jwt;
  if (!token) throw new UnauthenticatedError("IAM answered without a token");
  return token;
}

/**
 * The JWT the FHIR gateway accepts for the current request's user. It carries `permissions` and
 * `activeOrganizationId`, which the gateway and the FHIR server use for authorization and tenant scoping,
 * and IAM issues it with a short expiry, so it is fetched per request (once: `cache`).
 *
 * This needs IAM's session cookie to reach this app, which works while both run on the same host (cookies
 * are shared across ports). When IAM is upgraded to issue gateway-ready OAuth access tokens, only this
 * function changes.
 */
export const getGatewayToken = cache(async (): Promise<string> => {
  await connection(); // request-time work, never part of a prerender (see getRequestIamContext)
  return fetchIamJwt(await headers());
});

/**
 * The claims (payload) of a JWT, without verifying it. Only for a token we just received directly from IAM
 * over our own request: the gateway verifies the signature itself when the token is used there.
 */
export function decodeJwtClaims(token: string): unknown {
  const payload = token.split(".")[1];
  if (!payload) throw new UnauthenticatedError("Malformed token");
  return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
}

import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { UnauthenticatedError } from "../errors/app-error";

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
  if (!cookie) throw new UnauthenticatedError("No IAM session cookie");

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
    throw new UnauthenticatedError(`IAM could not be reached for a token: ${error instanceof Error ? error.message : "unknown error"}`);
  }
  if (!response.ok) throw new UnauthenticatedError(`IAM refused to issue a token (${response.status})`);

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

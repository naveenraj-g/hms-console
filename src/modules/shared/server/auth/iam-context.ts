import "server-only";

import { cache } from "react";
import { headers as requestHeaders } from "next/headers";
import { parseIamContext, type IamContext } from "@/modules/shared/entities/auth/iam-context";
import { auth } from "./auth";
import { decodeJwtClaims, fetchIamJwt } from "./gateway-token";

const USERINFO_TIMEOUT_MS = 5000;

/**
 * What IAM knows about the user right now: role, redirect URL, applications with their menus,
 * permissions, organisations and the active organisation. Returns null if IAM cannot be reached; callers
 * must then fall back (default page, no extra menus) and never block the user on this.
 *
 * Two sources, same data (IAM builds both with one function):
 *  1. IAM's `jwt()` token, fetched with the user's IAM session cookie (`fetchIamJwt`). The same token is what
 *     the FHIR gateway gets, so one call serves both, and it does not depend on the OAuth token refresh.
 *  2. The OIDC userinfo endpoint with the access token Better Auth stored for this user. Used when the
 *     cookie route is not available (IAM on another domain, no IAM cookie).
 * Our own session cookie holds only the basic profile, and IAM changes (a new permission, a role switch)
 * would not show up there until the next sign-in.
 */
export async function getIamContext(headers: Headers): Promise<IamContext | null> {
  try {
    return parseIamContext(decodeJwtClaims(await fetchIamJwt(headers)));
  } catch {
    // Fall through to userinfo.
  }
  return getIamContextFromUserinfo(headers);
}

async function getIamContextFromUserinfo(headers: Headers): Promise<IamContext | null> {
  try {
    const { accessToken } = await auth.api.getAccessToken({
      // No database: the linked account (with its tokens) lives in a cookie (`storeAccountCookie`).
      body: { useAccountCookie: true },
      headers,
    });

    const response = await fetch(`${process.env.BETTER_AUTH_URL}/api/auth/oauth2/userinfo`, {
      headers: { authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(USERINFO_TIMEOUT_MS),
    });
    if (!response.ok) {
      console.warn(`[iam] userinfo answered ${response.status}`);
      return null;
    }

    return parseIamContext(await response.json());
  } catch (error) {
    console.warn("[iam] could not read the user context:", error instanceof Error ? error.message : error);
    return null;
  }
}

/**
 * Same, for the current request (Server Components, layouts, actions). `cache` makes the sidebar,
 * the user menu and a page guard share ONE userinfo call per request. Call inside <Suspense>.
 */
export const getRequestIamContext = cache(async () => getIamContext(await requestHeaders()));

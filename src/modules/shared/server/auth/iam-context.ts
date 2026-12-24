import "server-only";

import { cache } from "react";
import { headers as requestHeaders } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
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
  } catch (error) {
    // Next stops a prerender by throwing from the request-time call it reached: that must not be taken for an
    // IAM failure (and must not start the userinfo call below).
    unstable_rethrow(error);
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
    unstable_rethrow(error);
    console.warn("[iam] could not read the user context:", error instanceof Error ? error.message : error);
    return null;
  }
}

/**
 * Same, for the current request (Server Components, layouts, actions). `cache` makes the sidebar,
 * the user menu and a page guard share ONE userinfo call per request. Call inside <Suspense>.
 *
 * `connection()` first: this is request-time work (the user's cookies, then calls to IAM). Without it Next
 * may start the IAM calls while it prerenders a page's shell or a prefetch, cancel them when the prerender
 * ends, and the failure was logged as "could not read the user context" although nothing was wrong.
 */
export const getRequestIamContext = cache(async () => {
  await connection();
  return getIamContext(await requestHeaders());
});

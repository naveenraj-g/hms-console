import "server-only";

import { auth } from "./auth";

/** What IAM knows about the user's active role right now. */
export interface IamRoleContext {
  activeRole: string | null;
  /** Where IAM wants this role to land after sign-in. Untrusted: validate before redirecting. */
  activeRoleRedirectUrl: string | null;
}

const USERINFO_TIMEOUT_MS = 5000;

const asString = (value: unknown) => (typeof value === "string" && value ? value : null);

/**
 * Asks IAM for the user's current role and redirect URL.
 *
 * Our own session cookie holds only the basic profile, and IAM changes (switching role or
 * organisation) would not show up there until the next sign-in. IAM's OIDC userinfo endpoint adds
 * `activeRole` and `activeRoleRedirectUrl` (`customUserInfoClaims` in bezs-iam), so we call it
 * with the access token Better Auth stored for this user. Returns null if IAM cannot be reached
 * or answers with an error; callers fall back to a default page and never block sign-in on this.
 */
export async function getIamRoleContext(headers: Headers): Promise<IamRoleContext | null> {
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
      console.warn(`[post-login] IAM userinfo answered ${response.status}`);
      return null;
    }

    const claims = (await response.json()) as Record<string, unknown>;
    return {
      activeRole: asString(claims.activeRole),
      activeRoleRedirectUrl: asString(claims.activeRoleRedirectUrl),
    };
  } catch (error) {
    console.warn("[post-login] could not read the role from IAM:", error instanceof Error ? error.message : error);
    return null;
  }
}

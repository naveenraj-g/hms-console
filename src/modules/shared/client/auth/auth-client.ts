"use client";

import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
});

export const { useSession } = authClient;

/**
 * Signs out here and at IAM. Returns true when the browser is already on its
 * way to IAM's logout page, so the caller must not navigate elsewhere.
 */
export async function signOut() {
  const { data } = await authClient.signOut();
  return Boolean(data && "url" in data && data.url);
}

export type AuthMode = "signin" | "signup";

/**
 * Starts the authorization code + PKCE flow and sends the browser straight to IAM.
 * "signup" adds `prompt=create` (OIDC Prompt Create), which IAM answers with its
 * sign-up page instead of the sign-in page.
 */
export async function startIamAuth(mode: AuthMode, callbackURL = "/") {
  const { data, error } = await authClient.signIn.social({
    provider: process.env.NEXT_PUBLIC_BETTER_AUTH_PROVIDER_ID ?? "iam",
    callbackURL,
    // We navigate ourselves so we can add `prompt=create` for sign-up.
    disableRedirect: true,
  });

  if (error || !data?.url) return { error: error?.message ?? "Could not start sign-in" };

  const url = new URL(data.url);
  if (mode === "signup") url.searchParams.set("prompt", "create");
  window.location.assign(url.toString());
  return { error: null };
}

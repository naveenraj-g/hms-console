"use client";

import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
});

export const { useSession, signOut } = authClient;

/** Starts the authorization code + PKCE flow against the IAM server. */
export function signInWithIam(callbackURL = "/") {
  return authClient.signIn.social({
    provider: process.env.NEXT_PUBLIC_BETTER_AUTH_PROVIDER_ID ?? "iam",
    callbackURL,
  });
}

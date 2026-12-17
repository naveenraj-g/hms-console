import "server-only";

import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { genericOAuth } from "better-auth/plugins";

import { providerLogoutFallback } from "./provider-logout";

/**
 * This app is an OAuth/OIDC *client* of the IAM server (bezs-iam).
 * Flow: authorization code + PKCE (S256), confidential client (client secret).
 *
 * NOTE: BETTER_AUTH_URL in .env points at the IAM server, not this app,
 * so `baseURL` is set explicitly to this app's own URL. Otherwise the
 * redirect_uri sent to IAM would point at the wrong host.
 */
export const IAM_PROVIDER_ID = process.env.BETTER_AUTH_PROVIDER_ID ?? "iam";

const IAM_URL = process.env.BETTER_AUTH_URL!;

export const auth = betterAuth({
  baseURL: process.env.NEXT_PUBLIC_APP_URL!,
  secret: process.env.BETTER_AUTH_SECRET!,

  // No database: session lives in an encrypted cookie (stateless mode).
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 7 * 24 * 60 * 60,
      strategy: "jwe",
      refreshCache: true,
    },
  },
  account: {
    storeStateStrategy: "cookie",
    storeAccountCookie: true,
  },

  hooks: { after: providerLogoutFallback(IAM_PROVIDER_ID) },

  advanced: {
    // localhost cookies are shared across ports; keep ours distinct from IAM's.
    cookiePrefix: "hms-console",
  },

  plugins: [
    genericOAuth({
      config: [
        {
          providerId: IAM_PROVIDER_ID,
          discoveryUrl: `${IAM_URL}/api/auth/.well-known/openid-configuration`,
          clientId: process.env.NEXT_PUBLIC_BETTER_AUTH_CLIENT_ID!,
          clientSecret: process.env.BETTER_AUTH_CLIENT_SECRET!,
          scopes: ["openid", "profile", "email", "offline_access"],
          pkce: true,
          // Sign-out also ends the IAM session (RP-initiated logout).
          // Must be registered under the IAM client's post logout redirect URIs.
          postLogoutRedirectURI: process.env.NEXT_PUBLIC_APP_URL,
        },
      ],
    }),
    // Must be the last plugin.
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;

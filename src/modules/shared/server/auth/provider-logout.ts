import "server-only";

import { createAuthMiddleware } from "better-auth/api";
import { getAccountCookie } from "better-auth/cookies";

/**
 * Makes sign-out always end the IAM session too.
 *
 * Better Auth builds the IAM logout address from the session and account in the
 * server's store. This app has no database, so that store is process memory: it
 * is empty after a restart or on another server instance, and sign-out then
 * cleared only our cookies, leaving the user signed in at IAM. When that
 * happens, build the address from the browser's account cookie instead. Without
 * the cookie there is no ID token, and IAM asks the user to confirm the logout.
 */
export function providerLogoutFallback(providerId: string) {
  return createAuthMiddleware(async (ctx) => {
    if (ctx.path !== "/sign-out") return;
    const returned = ctx.context.returned as { url?: string } | undefined;
    if (returned?.url) return;

    const provider = ctx.context.socialProviders.find(
      (candidate) => candidate.id === providerId,
    );
    // The request still carries the cookie, although the response expires it.
    const account = await getAccountCookie(ctx).catch(() => null);
    const url = await provider?.createEndSessionURL?.({
      idToken:
        account?.providerId === providerId
          ? (account.idToken ?? undefined)
          : undefined,
    });
    if (!url) return;

    return ctx.json({
      success: true,
      url: url.toString(),
      redirect: !ctx.body?.disableRedirect,
    });
  });
}

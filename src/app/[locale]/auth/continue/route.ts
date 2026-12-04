import { NextResponse, type NextRequest } from "next/server";
import { headers } from "next/headers";
import { routing } from "@/i18n/routing";
import { getIamRoleContext } from "@/modules/shared/server/auth/iam-context";
import { getSession } from "@/modules/shared/server/auth/get-session";
import { parseAllowedOrigins, resolvePostLoginTarget } from "@/modules/shared/entities/auth/post-login";

/**
 * Post-login router. Sign-in and sign-up send the user here (`callbackURL`), and this decides where
 * they actually land from the role IAM reports: IAM's redirect URL for the role, else a default.
 * Public pages and links never need to know about roles.
 */
export async function GET(request: NextRequest, context: RouteContext<"/[locale]/auth/continue">) {
  const { locale } = await context.params;
  const noStore = { "cache-control": "no-store" };

  // The proxy already requires a session cookie; this confirms the session is real.
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL(`/${locale}`, request.url), { status: 303, headers: noStore });

  const iam = await getIamRoleContext(await headers());
  const target = resolvePostLoginTarget({
    redirectUrl: iam?.activeRoleRedirectUrl,
    role: iam?.activeRole,
    locale,
    locales: routing.locales,
    allowedOrigins: parseAllowedOrigins(process.env.POST_LOGIN_ALLOWED_ORIGINS),
  });

  return NextResponse.redirect(new URL(target, request.url), { status: 303, headers: noStore });
}

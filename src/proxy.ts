import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { getSessionCookie } from "better-auth/cookies";
import { routing } from "./i18n/routing";

const handleI18nRouting = createMiddleware(routing);

// Paths (without locale prefix) that don't need a session.
const PUBLIC_PATHS = ["/", "/about", "/fhir", "/modules"];

function splitLocale(pathname: string) {
  const locale = routing.locales.find((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  const rest = locale ? pathname.slice(locale.length + 1) || "/" : pathname;
  return { locale: locale ?? routing.defaultLocale, path: rest };
}

function isPublic(path: string) {
  return PUBLIC_PATHS.some((p) => path === p || (p !== "/" && path.startsWith(`${p}/`)));
}

export default function proxy(request: NextRequest) {
  // 1) Locale routing (redirects, rewrites, locale cookie).
  const response = handleI18nRouting(request);

  // 2) Auth gate. Optimistic check only (cookie presence); real validation happens
  //    server-side via auth.api.getSession() where data is actually accessed.
  const { locale, path } = splitLocale(request.nextUrl.pathname);
  if (isPublic(path)) return response;

  const hasSession = getSessionCookie(request, { cookiePrefix: "hms-console" });
  if (!hasSession) {
    return NextResponse.redirect(new URL(`/${locale}`, request.url));
  }
  return response;
}

export const config = {
  // Everything except API routes, Next internals and files with an extension.
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};

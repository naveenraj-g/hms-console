import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Optimistic check only (cookie presence). Real validation happens server-side
// via auth.api.getSession() where data is actually accessed.
export function proxy(request: NextRequest) {
  // Home page is public: it renders its own signed-in / signed-out state.
  if (request.nextUrl.pathname === "/") return NextResponse.next();

  const hasSession = getSessionCookie(request, { cookiePrefix: "hms-console" });

  if (!hasSession) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api/auth|login|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|gif|webp|ico)$).*)",
  ],
};

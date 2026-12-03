import "server-only";

import { headers } from "next/headers";
import { connection } from "next/server";
import { auth } from "./auth";

/**
 * Current session or null. Reads request headers, so call inside <Suspense>.
 *
 * `connection()` marks this as request-time work: Better Auth compares the session expiry
 * with the current time, which Cache Components does not allow while prerendering a shell.
 */
export async function getSession() {
  await connection();
  return auth.api.getSession({ headers: await headers() });
}

import "server-only";

import { headers } from "next/headers";
import { auth } from "./auth";

/** Current session or null. Reads request headers, so call inside <Suspense>. */
export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

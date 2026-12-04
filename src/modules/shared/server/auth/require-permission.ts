import "server-only";

import { forbidden, unauthorized } from "next/navigation";
import { getSession } from "./get-session";
import { getRequestIamContext } from "./iam-context";

/**
 * Page guard: call at the top of a Server Component page (inside <Suspense>).
 *
 * Hiding a menu entry is not security, so every page that must be restricted calls this with the
 * permission key(s) it needs (any one is enough, e.g. "patient:read"). No session shows the sign-in
 * screen (401); a missing permission shows the forbidden screen (403). If IAM cannot be reached the
 * answer is forbidden: unknown permissions are never treated as granted.
 */
export async function requirePermission(...keys: string[]) {
  const session = await getSession();
  if (!session) unauthorized();

  const iam = await getRequestIamContext();
  if (!iam || !keys.some((key) => iam.permissions.includes(key))) forbidden();

  return { session, iam };
}

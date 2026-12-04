import "server-only";

import { ForbiddenError, UnauthenticatedError } from "../errors";
import { getRequestIamContext } from "./iam-context";
import { getSession } from "./get-session";

/**
 * The same check as the page guard and `permissionAction`, for route handlers: no session is UNAUTHENTICATED, a
 * missing permission (any one of `keys` is enough) or an unreachable IAM is FORBIDDEN. Returns IAM's context
 * (for example the active organisation). Call inside a request, in a `try` that maps errors to a response.
 */
export async function assertPermission(...keys: string[]) {
  if (!(await getSession())) throw new UnauthenticatedError();
  const iam = await getRequestIamContext();
  if (!iam || !keys.some((key) => iam.permissions.includes(key))) throw new ForbiddenError("Missing permission", { required: keys });
  return iam;
}

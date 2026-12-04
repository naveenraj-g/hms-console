import "server-only";

import { createSafeActionClient } from "next-safe-action";
import { z } from "zod";
import { configureZodMessages } from "@/modules/shared/entities/validation/zod-config";
import { ForbiddenError, UnauthenticatedError, toActionError } from "../errors";
import { logger } from "../logging/logger";
import { getRequestIamContext } from "../auth/iam-context";
import { getSession } from "../auth/get-session";

// Validation messages become translation keys (see entities/validation/messages.ts).
configureZodMessages();

/**
 * The base for every server action. An action says what it is (`metadata`), what it accepts
 * (`inputSchema`, a Zod schema) and what it does (`action`):
 *
 *   export const createThing = permissionAction("thing:create")
 *     .metadata({ name: "thing.create" })
 *     .inputSchema(CreateThingSchema)
 *     .action(async ({ parsedInput, ctx }) => { ... return thing; });
 *
 * What the browser gets back (`result`):
 *  - `data`              on success;
 *  - `validationErrors`  when the input failed its schema, nested by field (the form hook puts these on the fields);
 *  - `serverError`       an `ActionError` (code, detail, fieldErrors, reference) for everything else.
 * Throwing an `AppError` anywhere (action, service, middleware) ends up as `serverError`; any other
 * throw becomes INTERNAL with the details only in the log. redirect(), notFound(), forbidden() and
 * unauthorized() are passed through to Next untouched.
 */
export const actionClient = createSafeActionClient({
  defineMetadataSchema: () => z.object({ name: z.string() }),
  handleServerError: (error, { metadata }) => toActionError(error, { action: metadata.name }),
}).use(async ({ next, metadata }) => {
  const started = Date.now();
  const result = await next();
  const outcome = result.success ? "ok" : result.validationErrors ? "invalid" : "failed";
  logger.info(`action ${metadata.name} ${outcome}`, { action: metadata.name, outcome, durationMs: Date.now() - started });
  return result;
});

/** Any signed-in user. Without a session the action answers UNAUTHENTICATED (the UI asks to sign in again). */
export const authedAction = actionClient.use(async ({ next }) => {
  const session = await getSession();
  if (!session) throw new UnauthenticatedError();
  return next({ ctx: { session } });
});

/**
 * Signed in AND holding at least one of the given IAM permission keys (for example "location:create").
 * Same check as the page guard `requirePermission`, so a page and its actions agree. If IAM cannot be
 * reached the answer is FORBIDDEN: unknown permissions are never treated as granted.
 */
export function permissionAction(...keys: string[]) {
  return authedAction.use(async ({ next, ctx }) => {
    const iam = await getRequestIamContext();
    if (!iam || !keys.some((key) => iam.permissions.includes(key))) {
      throw new ForbiddenError("Missing permission", { required: keys });
    }
    return next({ ctx: { ...ctx, iam } });
  });
}

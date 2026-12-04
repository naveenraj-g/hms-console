import "server-only";

import { forbidden, notFound, unauthorized } from "next/navigation";
import { unstable_rethrow } from "next/navigation";
import type { ActionError } from "@/modules/shared/entities/errors";
import { AppError } from "./app-error";
import { toActionError } from "./to-action-error";

/**
 * Runs a read for a page and turns a failure into something the page can show.
 *  - no session, no permission, not found: Next's own screens (`unauthorized()`, `forbidden()`, `notFound()`),
 *    which render the shared 401, 403 and 404 views;
 *  - anything else (the gateway is down, a bad answer, a bug): returned as an `ActionError`, logged once with
 *    its reference, for the page to show with `<FormServerError>` instead of a blank error page.
 * Navigation interrupts thrown inside `load` pass through untouched.
 *
 * @example
 *   const result = await loadForPage(() => listOrganizationsController(query));
 *   if (result.error) return <FormServerError error={result.error} />;
 */
export async function loadForPage<T>(load: () => Promise<T>): Promise<{ data: T; error?: undefined } | { data?: undefined; error: ActionError }> {
  try {
    return { data: await load() };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof AppError) {
      if (error.code === "UNAUTHENTICATED") unauthorized();
      if (error.code === "FORBIDDEN") forbidden();
      if (error.code === "NOT_FOUND") notFound();
    }
    return { error: toActionError(error, { action: "page.read" }) };
  }
}

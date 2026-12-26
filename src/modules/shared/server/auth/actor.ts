import "server-only";

import { cache } from "react";
import { randomUUID } from "node:crypto";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { UnauthenticatedError } from "../errors/app-error";
import { logger } from "../logging";
import { getGatewayToken } from "./gateway-token";
import { getSession } from "./get-session";

/**
 * The current request's actor: signed-in user, gateway token and a fresh request id. Computed once per
 * request (`cache`), so a page, its guards and its actions share one token fetch. Throws UNAUTHENTICATED
 * without a session. Call inside <Suspense> (it reads the request).
 */
export const getActor = cache(async (): Promise<Actor> => {
  const session = await getSession();
  if (!session) {
    logger.warn("no console session, sign-in needed", { reason: "no-session" });
    throw new UnauthenticatedError();
  }
  return { userId: session.user.id, token: await getGatewayToken(), requestId: randomUUID() };
});

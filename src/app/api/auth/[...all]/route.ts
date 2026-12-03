import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/modules/shared/server/auth/auth";

export const { GET, POST } = toNextJsHandler(auth);

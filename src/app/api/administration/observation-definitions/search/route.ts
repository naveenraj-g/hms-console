import { NextResponse, type NextRequest } from "next/server";
import { searchObservationDefinitionOptionsController } from "@/modules/administration/server/interface-adapters/observation-definitions";
import { toActionError } from "@/modules/shared/server/errors";

/**
 * GET /api/administration/observation-definitions/search?q=text : the first result fields whose name contains `q`, as
 * `{ items: [{ reference, name }] }`, for the picker on a test (ActivityDefinition). The gateway checks the read permission.
 */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  try {
    return NextResponse.json({ items: await searchObservationDefinitionOptionsController(q) });
  } catch (error) {
    const failure = toActionError(error, { action: "administration.observation-definitions.search" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502 });
  }
}

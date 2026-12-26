import { NextResponse, type NextRequest } from "next/server";
import { searchActivityDefinitionOptionsController } from "@/modules/administration/server/interface-adapters/activity-definitions";
import { toActionError } from "@/modules/shared/server/errors";

/**
 * GET /api/administration/activity-definitions/search?q=text : the first tests and scans whose title, name or code
 * contains `q`, as `{ items: [{ reference, name }] }`, for the picker on a price definition (ChargeItemDefinition).
 * The gateway checks the read permission.
 */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  try {
    return NextResponse.json({ items: await searchActivityDefinitionOptionsController(q) });
  } catch (error) {
    const failure = toActionError(error, { action: "administration.activity-definitions.search" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502 });
  }
}

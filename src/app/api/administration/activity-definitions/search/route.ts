import { NextResponse, type NextRequest } from "next/server";
import { searchActivityDefinitionOptionsController } from "@/modules/administration/server/interface-adapters/activity-definitions";
import { toActionError } from "@/modules/shared/server/errors";

/**
 * GET /api/administration/activity-definitions/search?q=text : the first tests and scans whose title, name or code
 * contains `q`, as `{ items: [{ reference, name }] }`, for the picker on a price definition (ChargeItemDefinition).
 * With `as=canonical` the reference is the test's canonical URL, and tests without one are left out (for an action of a plan definition).
 * The gateway checks the read permission.
 */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  const as = request.nextUrl.searchParams.get("as") === "canonical" ? "canonical" : "reference";
  try {
    return NextResponse.json({ items: await searchActivityDefinitionOptionsController(q, as) });
  } catch (error) {
    const failure = toActionError(error, { action: "administration.activity-definitions.search" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502 });
  }
}

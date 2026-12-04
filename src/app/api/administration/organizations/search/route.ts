import { NextResponse, type NextRequest } from "next/server";
import { toActionError } from "@/modules/shared/server/errors";
import { searchOrganizationOptionsController } from "@/modules/administration/server/interface-adapters/organizations/search-organizations.controller";

/**
 * GET /api/administration/organizations/search?q=ku : the first organizations whose name starts with `q`,
 * for the "part of" picker. The gateway checks `organization:read` from the user's token.
 */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  try {
    return NextResponse.json({ items: await searchOrganizationOptionsController(q) });
  } catch (error) {
    const failure = toActionError(error, { action: "administration.organizations.search" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502 });
  }
}

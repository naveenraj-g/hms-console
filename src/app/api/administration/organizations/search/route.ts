import { NextResponse, type NextRequest } from "next/server";
import { toActionError } from "@/modules/shared/server/errors";
import { searchOrganizationOptionsController } from "@/modules/administration/server/interface-adapters/organizations";

/**
 * GET /api/administration/organizations/search?q=ku&exclude=12 : the first active organizations whose name contains
 * `q`, for the "part of" picker; `exclude` is the record being edited (it and what is inside it are left out). The gateway checks `organization:read` from the user's token.
 */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  // The record being edited: it, and everything inside it, is not offered as a parent (that would make a loop).
  const exclude = request.nextUrl.searchParams.get("exclude");
  if (exclude !== null && !/^[A-Za-z0-9\-.]{1,64}$/.test(exclude)) return NextResponse.json({ code: "INVALID_INPUT" }, { status: 400 });
  try {
    return NextResponse.json({ items: await searchOrganizationOptionsController(q, 20, exclude ?? undefined) });
  } catch (error) {
    const failure = toActionError(error, { action: "administration.organizations.search" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502 });
  }
}

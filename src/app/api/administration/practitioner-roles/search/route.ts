import { NextResponse, type NextRequest } from "next/server";
import { toActionError } from "@/modules/shared/server/errors";
import { searchPractitionerRoleOptionsController } from "@/modules/administration/server/interface-adapters/practitioner-roles";

/** GET /api/administration/practitioner-roles/search?q=icu : the first practitioner roles matching `q`, for pickers. */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  try {
    return NextResponse.json({ items: await searchPractitionerRoleOptionsController(q) });
  } catch (error) {
    const failure = toActionError(error, { action: "administration.practitioner-roles.search" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502 });
  }
}

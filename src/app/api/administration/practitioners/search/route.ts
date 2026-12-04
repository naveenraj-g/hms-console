import { NextResponse, type NextRequest } from "next/server";
import { toActionError } from "@/modules/shared/server/errors";
import { searchPractitionerOptionsController } from "@/modules/administration/server/interface-adapters/practitioners";

/** GET /api/administration/practitioners/search?q=rao : the first practitioners whose name contains `q`, for pickers. */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  try {
    return NextResponse.json({ items: await searchPractitionerOptionsController(q) });
  } catch (error) {
    const failure = toActionError(error, { action: "administration.practitioners.search" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502 });
  }
}

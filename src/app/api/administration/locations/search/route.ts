import { NextResponse, type NextRequest } from "next/server";
import { toActionError } from "@/modules/shared/server/errors";
import { searchLocationOptionsController } from "@/modules/administration/server/interface-adapters/locations/location.controllers";

/** GET /api/administration/locations/search?q=ward : the first locations whose name contains `q`, for the "part of" picker. */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  try {
    return NextResponse.json({ items: await searchLocationOptionsController(q) });
  } catch (error) {
    const failure = toActionError(error, { action: "administration.locations.search" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502 });
  }
}

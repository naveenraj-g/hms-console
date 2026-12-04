import { NextResponse, type NextRequest } from "next/server";
import { toActionError } from "@/modules/shared/server/errors";
import { searchLocationOptionsController } from "@/modules/administration/server/interface-adapters/locations";

/**
 * GET /api/administration/locations/search?q=ward&exclude=12&childType=ro : the first active locations whose name contains
 * `q` that may hold the record, for the "part of" picker (see `searchLocationOptionsUseCase`).
 */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  // The record being edited (it and what is inside it are left out), and the kind of place being created or edited.
  const exclude = request.nextUrl.searchParams.get("exclude");
  const childType = request.nextUrl.searchParams.get("childType");
  if ((exclude !== null && !/^[A-Za-z0-9\-.]{1,64}$/.test(exclude)) || (childType !== null && !/^[a-z]{1,10}$/.test(childType))) {
    return NextResponse.json({ code: "INVALID_INPUT" }, { status: 400 });
  }
  try {
    return NextResponse.json({ items: await searchLocationOptionsController(q, { excludeId: exclude ?? undefined, childTypeCode: childType ?? undefined }) });
  } catch (error) {
    const failure = toActionError(error, { action: "administration.locations.search" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502 });
  }
}

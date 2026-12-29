import { NextResponse, type NextRequest } from "next/server";
import { toActionError } from "@/modules/shared/server/errors";
import { searchDeviceDefinitionOptionsController } from "@/modules/administration/server/interface-adapters/device-definitions";

/** GET /api/administration/device-definitions/search?q=bc : the first device definitions matching `q`, for pickers. */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  try {
    return NextResponse.json({ items: await searchDeviceDefinitionOptionsController(q) });
  } catch (error) {
    const failure = toActionError(error, { action: "administration.device-definitions.search" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502 });
  }
}

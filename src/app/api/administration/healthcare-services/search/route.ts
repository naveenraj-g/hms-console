import { NextResponse, type NextRequest } from "next/server";
import { toActionError } from "@/modules/shared/server/errors";
import { searchHealthcareServiceOptionsController } from "@/modules/administration/server/interface-adapters/healthcare-services";

/** GET /api/administration/healthcare-services/search?q=rao : the first healthcare services whose name contains `q`, for pickers. */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  try {
    return NextResponse.json({ items: await searchHealthcareServiceOptionsController(q) });
  } catch (error) {
    const failure = toActionError(error, { action: "administration.healthcare-services.search" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502 });
  }
}

import { NextResponse, type NextRequest } from "next/server";
import { toActionError } from "@/modules/shared/server/errors";
import { searchEndpointOptionsController } from "@/modules/administration/server/interface-adapters/organizations/search-endpoints.controller";

/** GET /api/administration/endpoints/search?q=fhir : endpoints whose name contains `q`, for the organization form's picker. */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  try {
    return NextResponse.json({ items: await searchEndpointOptionsController(q) });
  } catch (error) {
    const failure = toActionError(error, { action: "administration.endpoints.search" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502 });
  }
}


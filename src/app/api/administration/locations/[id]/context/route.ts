import { NextResponse, type NextRequest } from "next/server";
import { getLocationContextController } from "@/modules/administration/server/interface-adapters/locations";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/administration/locations/<id>/context: one location with its FHIR JSON, its chain of parents and the first
 * page of what is directly inside it, read in one gateway request. The gateway checks `location:read`.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ID.test(id)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    return NextResponse.json(await getLocationContextController(id));
  } catch (error) {
    const failure = toActionError(error, { action: "administration.locations.context" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502 });
  }
}

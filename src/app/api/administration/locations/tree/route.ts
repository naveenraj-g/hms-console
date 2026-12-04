import { NextResponse, type NextRequest } from "next/server";
import { listLocationChildrenController } from "@/modules/administration/server/interface-adapters/locations";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/administration/locations/tree?parent=<id>&offset=0: one page of the locations directly inside `parent`
 * (`parent=root`, or none, for the top-level ones), each with how many it holds. The gateway checks `location:read`
 * from the signed-in user's token.
 */
export async function GET(request: NextRequest) {
  const parameter = request.nextUrl.searchParams.get("parent") ?? "root";
  const parent = parameter === "root" ? null : parameter;
  const offset = Number(request.nextUrl.searchParams.get("offset") ?? "0");
  if ((parent !== null && !ID.test(parent)) || !Number.isInteger(offset) || offset < 0 || offset > 1_000_000) {
    return NextResponse.json({ code: "INVALID_INPUT" }, { status: 400 });
  }
  try {
    return NextResponse.json(await listLocationChildrenController(parent, offset));
  } catch (error) {
    const failure = toActionError(error, { action: "administration.locations.tree" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502 });
  }
}

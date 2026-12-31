import { NextResponse, type NextRequest } from "next/server";
import { getMarController } from "@/modules/nurse/server/interface-adapters/mar";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/nurse/stays/<stayId>/medicines?day=YYYY-MM-DD: the doses due and recorded for one chart day. The gateway checks
 * `medication_request:read` and `medication_administration:read` from the signed-in user's token.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ stayId: string }> }) {
  const { stayId } = await params;
  if (!ID.test(stayId)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    return NextResponse.json(await getMarController(stayId, request.nextUrl.searchParams.get("day") ?? undefined));
  } catch (error) {
    const failure = toActionError(error, { action: "nurse.mar.view" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}

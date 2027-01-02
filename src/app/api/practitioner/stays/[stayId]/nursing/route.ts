import { NextResponse, type NextRequest } from "next/server";
import { getStayNursingController } from "@/modules/practitioner/server/interface-adapters/nursing";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/practitioner/stays/<stayId>/nursing?day=YYYY-MM-DD: the rounds the nurses wrote for one chart day (vitals, intake and
 * output, notes, shift reports), for the doctor's read-only Nursing tab. The gateway checks `observation:read` from the signed-in
 * user's token.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ stayId: string }> }) {
  const { stayId } = await params;
  if (!ID.test(stayId)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    return NextResponse.json(await getStayNursingController(stayId, request.nextUrl.searchParams.get("day") ?? undefined));
  } catch (error) {
    const failure = toActionError(error, { action: "practitioner.stay.nursing" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}

import { NextResponse, type NextRequest } from "next/server";
import { viewStayRoundController } from "@/modules/practitioner/server/interface-adapters/nursing";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/practitioner/stays/<stayId>/rounds/<roundId>?day=YYYY-MM-DD: one round for the quick-view drawer, as `{ entity, fhir,
 * related }`: the round and the FHIR Observations it is made of. The gateway checks `observation:read` from the signed-in user's token.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ stayId: string; roundId: string }> }) {
  const { stayId, roundId } = await params;
  if (!ID.test(stayId) || !ID.test(roundId)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    return NextResponse.json(await viewStayRoundController(stayId, roundId, request.nextUrl.searchParams.get("day") ?? undefined));
  } catch (error) {
    const failure = toActionError(error, { action: "practitioner.stay.round" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}

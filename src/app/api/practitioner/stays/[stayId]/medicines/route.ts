import { NextResponse, type NextRequest } from "next/server";
import { getStayMedicinesController } from "@/modules/practitioner/server/interface-adapters/nursing";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/practitioner/stays/<stayId>/medicines?day=YYYY-MM-DD: the doses due and given for one chart day, the pharmacy's answer
 * for each medicine and the last dose given of each, for the doctor's Medicines tab. The gateway checks `medication_request:read`,
 * `medication_administration:read` and `medication_dispense:read` from the signed-in user's token.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ stayId: string }> }) {
  const { stayId } = await params;
  if (!ID.test(stayId)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    return NextResponse.json(await getStayMedicinesController(stayId, request.nextUrl.searchParams.get("day") ?? undefined));
  } catch (error) {
    const failure = toActionError(error, { action: "practitioner.stay.medicines" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}

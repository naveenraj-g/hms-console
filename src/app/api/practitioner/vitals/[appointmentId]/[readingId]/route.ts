import { NextResponse, type NextRequest } from "next/server";
import { viewVisitReadingController } from "@/modules/practitioner/server/interface-adapters/vitals";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/practitioner/vitals/<appointmentId>/<readingId>: one reading for the quick-view drawer, as `{ entity, fhir, related }`:
 * the reading and the FHIR Observations it is made of. The gateway checks `observation:read` from the signed-in user's token.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ appointmentId: string; readingId: string }> }) {
  const { appointmentId, readingId } = await params;
  if (!ID.test(appointmentId) || !ID.test(readingId)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    return NextResponse.json(await viewVisitReadingController(appointmentId, readingId));
  } catch (error) {
    const failure = toActionError(error, { action: "practitioner.vitals.view" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}

import { NextResponse, type NextRequest } from "next/server";
import { viewAppointmentController } from "@/modules/scheduling/server/interface-adapters/appointments";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/scheduling/appointments/<id>: one appointment for the quick-view drawer, as `{ entity, fhir, related }`:
 * the appointment with its referral, the FHIR JSON of the appointment and of what it points to (the referral and its
 * letters). The gateway checks `appointment:read` from the signed-in user's token.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ID.test(id)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    return NextResponse.json(await viewAppointmentController(id));
  } catch (error) {
    const failure = toActionError(error, { action: "scheduling.appointments.view" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}

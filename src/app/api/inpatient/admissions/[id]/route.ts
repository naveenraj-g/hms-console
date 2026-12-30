import { NextResponse, type NextRequest } from "next/server";
import { viewAdmissionController } from "@/modules/inpatient/server/interface-adapters/admissions";
import { toActionError } from "@/modules/shared/server/errors";

/**
 * GET /api/inpatient/admissions/<id>: one inpatient stay for the quick-view drawer, as `{ entity, fhir, related }`: the stay,
 * its Encounter and the patient. The gateway checks `encounter:read` from the signed-in user's token.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    return NextResponse.json(await viewAdmissionController(id));
  } catch (error) {
    const failure = toActionError(error, { action: "inpatient.admission.view" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}

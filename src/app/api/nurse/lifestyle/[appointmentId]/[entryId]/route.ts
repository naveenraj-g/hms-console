import { NextResponse, type NextRequest } from "next/server";
import { viewEntryController } from "@/modules/nurse/server/interface-adapters/lifestyle";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/nurse/lifestyle/<appointmentId>/<entryId>: one lifestyle entry for the quick-view drawer, as `{ entity, fhir, related }`.
 * The gateway checks `observation:read` from the signed-in user's token.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ appointmentId: string; entryId: string }> }) {
  const { appointmentId, entryId } = await params;
  if (!ID.test(appointmentId) || !ID.test(entryId)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    return NextResponse.json(await viewEntryController(appointmentId, entryId));
  } catch (error) {
    const failure = toActionError(error, { action: "nurse.lifestyle.view" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}

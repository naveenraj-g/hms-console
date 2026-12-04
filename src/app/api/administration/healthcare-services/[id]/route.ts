import { NextResponse, type NextRequest } from "next/server";
import { viewHealthcareServiceController } from "@/modules/administration/server/interface-adapters/healthcare-services";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/administration/healthcare-services/<id>: one healthcare service for the quick-view drawer, as `{ entity, fhir }`.
 * The gateway checks the `healthcare_service:read` permission from the signed-in user's token.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ID.test(id)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    return NextResponse.json(await viewHealthcareServiceController(id));
  } catch (error) {
    const failure = toActionError(error, { action: "administration.healthcare-services.view" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}

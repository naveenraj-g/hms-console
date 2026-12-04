import { NextResponse, type NextRequest } from "next/server";
import { viewDocumentReferenceController } from "@/modules/patients/server/interface-adapters/document-references";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/patients/document-references/<id>: one document reference for the quick-view drawer, as `{ entity, fhir }`.
 * The gateway checks the `document_reference:read` permission from the signed-in user's token.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ID.test(id)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    return NextResponse.json(await viewDocumentReferenceController(id));
  } catch (error) {
    const failure = toActionError(error, { action: "patients.document-references.view" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}

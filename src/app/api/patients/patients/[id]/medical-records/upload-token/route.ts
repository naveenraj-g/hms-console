import { NextResponse, type NextRequest } from "next/server";
import { createMedicalRecordUploadTokenController } from "@/modules/patients/server/interface-adapters/medical-records";
import { assertPermission } from "@/modules/shared/server/auth/assert-permission";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * POST /api/patients/patients/<id>/medical-records/upload-token: a short-lived token to upload this patient's
 * medical-record files straight to file storage. The browser sends nothing it could choose: the folder, the allowed
 * file types and the sizes are fixed on the server, and the patient must be one this user may read.
 * Needs `document_reference:create`.
 */
export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ID.test(id)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    await assertPermission("document_reference:create");
    return NextResponse.json(await createMedicalRecordUploadTokenController(id), { headers: { "cache-control": "no-store" } });
  } catch (error) {
    const failure = toActionError(error, { action: "patients.medicalRecords.uploadToken" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}

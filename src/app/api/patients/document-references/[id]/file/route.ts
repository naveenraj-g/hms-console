import { NextResponse, type NextRequest } from "next/server";
import { getMedicalRecordFileUrlController } from "@/modules/patients/server/interface-adapters/medical-records";
import { assertPermission } from "@/modules/shared/server/auth/assert-permission";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/patients/document-references/<id>/file?index=0&disposition=inline: opens one file of a medical record.
 * The record is read through the gateway first (so only someone who may read it gets a link), then the browser is
 * sent to a short-lived signed link from file storage. The browser never names a file, only a record and which file of it.
 * `inline` shows PDFs and images in the browser; `attachment` downloads. Needs `document_reference:read`.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const index = Number(request.nextUrl.searchParams.get("index") ?? "0");
  const disposition = request.nextUrl.searchParams.get("disposition") === "attachment" ? "attachment" : "inline";
  if (!ID.test(id) || !Number.isInteger(index) || index < 0 || index > 50) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    await assertPermission("document_reference:read");
    const { url } = await getMedicalRecordFileUrlController({ documentId: id, index, disposition });
    return NextResponse.redirect(url, { status: 302, headers: { "cache-control": "no-store" } });
  } catch (error) {
    const failure = toActionError(error, { action: "patients.medicalRecords.file" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}

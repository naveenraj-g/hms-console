import { NextResponse } from "next/server";
import { REPORT_FILE_WRITERS } from "@/modules/laboratory/entities/report-file";
import { createReportUploadToken } from "@/modules/laboratory/server/report-files";
import { assertPermission } from "@/modules/shared/server/auth/assert-permission";
import { getSession } from "@/modules/shared/server/auth/get-session";
import { toActionError } from "@/modules/shared/server/errors";

/**
 * POST /api/laboratory/reports/upload-token: a short-lived token to upload one report file (PDF or image, up to 10 MB)
 * straight to file storage. The folder and the limits are fixed on the server; the browser sends nothing.
 */
export async function POST() {
  try {
    const iam = await assertPermission(...REPORT_FILE_WRITERS);
    const session = await getSession();
    return NextResponse.json(await createReportUploadToken(session!.user.id, iam.activeOrganizationId ?? null), { headers: { "cache-control": "no-store" } });
  } catch (error) {
    const failure = toActionError(error, {
      action: "laboratory.reports.uploadToken",
    });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502;
    return NextResponse.json(failure, { status });
  }
}

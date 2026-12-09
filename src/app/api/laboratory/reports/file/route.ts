import { NextResponse, type NextRequest } from "next/server";
import { REPORT_FILE_READERS } from "@/modules/laboratory/entities/report-file";
import { reportFileUrl } from "@/modules/laboratory/server/report-files";
import { assertPermission } from "@/modules/shared/server/auth/assert-permission";
import { toActionError } from "@/modules/shared/server/errors";

const FILE_ID = /^[A-Za-z0-9_-]{6,80}$/;

/** GET /api/laboratory/reports/file?id=<file id>&disposition=inline: opens a report's file through a short-lived signed link. */
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id") ?? "";
  const disposition = request.nextUrl.searchParams.get("disposition") === "attachment" ? "attachment" : "inline";
  if (!FILE_ID.test(id)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    const iam = await assertPermission(...REPORT_FILE_READERS);
    const { url } = await reportFileUrl(id, iam.activeOrganizationId ?? null, disposition);
    return NextResponse.redirect(url, {
      status: 302,
      headers: { "cache-control": "no-store" },
    });
  } catch (error) {
    const failure = toActionError(error, { action: "laboratory.reports.file" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" || failure.code === "INVALID_INPUT" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}

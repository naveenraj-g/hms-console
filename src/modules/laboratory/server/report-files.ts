import "server-only";

import { REPORT_FILE_RULES } from "../entities/report-file";
import { createUploadToken, folderPath, getFileUrl, verifyFilesInFolder } from "@/modules/shared/server/filenest";

/**
 * Report files live in one folder per organisation, `<organisation>/laboratory/reports`. DEMO: the reports themselves
 * are kept in the browser, so there is no record to read first; the folder check below is what stops anyone opening
 * a file that is not a laboratory report. With real DiagnosticReports, read the report through the gateway first (as
 * medical records do) and open only the file ids it names.
 */
const folderFor = (orgId: string | null) => (orgId ? folderPath(orgId, "laboratory", "reports") : folderPath("laboratory", "reports"));

export async function createReportUploadToken(userId: string, orgId: string | null) {
  const token = await createUploadToken({
    folder: folderFor(orgId),
    ownerUserId: userId,
    ownerOrgId: orgId,
    allowedMimeTypes: REPORT_FILE_RULES.mimeTypes,
    maxSizeBytes: REPORT_FILE_RULES.maxSizeBytes,
    maxFiles: REPORT_FILE_RULES.maxFiles,
    metadata: { purpose: "diagnostic-report" },
  });
  return { token: token.token, expiresAt: token.expiresAt };
}

/** A signed link to a report file, after checking it is in the report folder of this organisation. */
export async function reportFileUrl(fileId: string, orgId: string | null, disposition: "inline" | "attachment") {
  await verifyFilesInFolder(folderFor(orgId), [fileId]);
  return getFileUrl(fileId, { disposition });
}

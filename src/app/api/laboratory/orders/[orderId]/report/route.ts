import { NextResponse, type NextRequest } from "next/server";
import { viewReportController } from "@/modules/laboratory/server/interface-adapters/work";
import { assertPermission } from "@/modules/shared/server/auth/assert-permission";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/laboratory/orders/<orderId>/report: one report for the "View report" drawer, as `{ entity, fhir, related }`: the report
 * laid out for reading, and the FHIR resources behind it. Needs the Pathology desk's menu key; the gateway checks the FHIR permissions.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  if (!ID.test(orderId)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    // The desk's own menu key: Pathology or Radiology (the controller checks that the order belongs to a desk the user may open).
    const iam = await Promise.allSettled([assertPermission("laboratory-pathology:read"), assertPermission("laboratory-radiology:read")]);
    if (iam.every((result) => result.status === "rejected")) throw (iam[0] as PromiseRejectedResult).reason;
    return NextResponse.json(await viewReportController(orderId));
  } catch (error) {
    const failure = toActionError(error, { action: "laboratory.report.view" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}

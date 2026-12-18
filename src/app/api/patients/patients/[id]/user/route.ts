import { NextResponse, type NextRequest } from "next/server";
import { MemberQuerySchema } from "@/modules/shared/entities/accounts";
import { getPatientAccountController } from "@/modules/patients/server/interface-adapters/patients";
import { assertPermission } from "@/modules/shared/server/auth/assert-permission";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/patients/patients/<id>/user?q=&role=&offset=: the linked user and one page of the people to choose from. It returns user
 * names and emails, and the gateway only asks `patient:read` for a link, so `patient:link` is checked here.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ID.test(id)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    await assertPermission("patient:link");
    return NextResponse.json(await getPatientAccountController(id, MemberQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams))));
  } catch (error) {
    const failure = toActionError(error, { action: "patients.patients.account" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}

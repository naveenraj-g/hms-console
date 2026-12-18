import { NextResponse, type NextRequest } from "next/server";
import { MemberQuerySchema } from "@/modules/shared/entities/accounts";
import { getPractitionerAccountController } from "@/modules/administration/server/interface-adapters/practitioners";
import { assertPermission } from "@/modules/shared/server/auth/assert-permission";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/administration/practitioners/<id>/user?q=&role=&offset=: the linked user and one page of the staff to choose from. It returns staff
 * names and emails, and the gateway only asks `practitioner:read` for a link, so `practitioner:link` is checked here.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ID.test(id)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    await assertPermission("practitioner:link");
    return NextResponse.json(await getPractitionerAccountController(id, MemberQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams))));
  } catch (error) {
    const failure = toActionError(error, { action: "administration.practitioners.account" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}

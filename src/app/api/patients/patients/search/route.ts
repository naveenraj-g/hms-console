import { NextResponse, type NextRequest } from "next/server";
import { searchPatientOptionsController } from "@/modules/patients/server/interface-adapters/patients";
import { toActionError } from "@/modules/shared/server/errors";

/** GET /api/patients/patients/search?q=rao : the first patients whose name contains `q`, for pickers. */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  try {
    return NextResponse.json({ items: await searchPatientOptionsController(q) });
  } catch (error) {
    const failure = toActionError(error, { action: "patients.patients.search" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502 });
  }
}

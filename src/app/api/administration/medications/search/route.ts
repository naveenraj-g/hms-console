import { NextResponse, type NextRequest } from "next/server";
import { toActionError } from "@/modules/shared/server/errors";
import { searchMedicationOptionsController } from "@/modules/administration/server/interface-adapters/medications";

/** GET /api/administration/medications/search?q=para : the first medications matching `q`, for pickers. */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  try {
    return NextResponse.json({ items: await searchMedicationOptionsController(q) });
  } catch (error) {
    const failure = toActionError(error, { action: "administration.medications.search" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502 });
  }
}

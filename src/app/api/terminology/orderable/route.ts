import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getActor } from "@/modules/shared/server/auth/actor";
import { toActionError } from "@/modules/shared/server/errors";
import { searchOrderableServices } from "@/modules/shared/server/terminology";

const QuerySchema = z.object({
  kind: z.enum(["pathology", "imaging"]).optional(),
  q: z.string().trim().max(80).default(""),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

/**
 * GET /api/terminology/orderable?kind=pathology&q=liver&offset=0&limit=30
 * The clinic's orderable tests and scans for the doctor's picker. The value set is named on the server (config
 * file), never by the browser, so the browser cannot ask for any other value set.
 */
export async function GET(request: NextRequest) {
  const parsed = QuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ code: "INVALID_INPUT" }, { status: 400 });

  try {
    return NextResponse.json(await searchOrderableServices(await getActor(), parsed.data));
  } catch (error) {
    const failure = toActionError(error, { action: "terminology.orderable" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502;
    return NextResponse.json(failure, { status });
  }
}

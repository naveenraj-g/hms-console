import { NextResponse, type NextRequest } from "next/server";
import { TerminologyQuerySchema } from "@/modules/shared/entities/terminology";
import { getActor } from "@/modules/shared/server/auth/actor";
import { toActionError } from "@/modules/shared/server/errors";
import { searchFieldConcepts } from "@/modules/shared/server/terminology";

/**
 * GET /api/terminology/field?resource=Organization&field=type&q=cl&offset=0&limit=30
 * A thin read for client-driven pickers (search as you type); the data comes from the gateway with the
 * signed-in user's token. The query is validated here, so the browser cannot ask for anything else.
 */
export async function GET(request: NextRequest) {
  const parsed = TerminologyQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ code: "INVALID_INPUT" }, { status: 400 });

  try {
    const page = await searchFieldConcepts(await getActor(), parsed.data);
    return NextResponse.json(page);
  } catch (error) {
    const failure = toActionError(error, { action: "terminology.field" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502;
    return NextResponse.json(failure, { status });
  }
}

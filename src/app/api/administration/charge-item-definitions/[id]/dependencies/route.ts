import { NextResponse, type NextRequest } from "next/server";
import { getChargeItemDefinitionDependenciesController } from "@/modules/administration/server/interface-adapters/charge-item-definitions";
import { DEPENDENCY_MODES, type DependencyMode } from "@/modules/shared/entities/hierarchy";
import { FHIR_ID } from "@/modules/shared/entities/fhir";
import { toActionError } from "@/modules/shared/server/errors";


/**
 * GET /api/administration/charge-item-definitions/<id>/dependencies?mode=delete: whether this price may go:
 * an active price is in use by billing and has to be retired first.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const mode = request.nextUrl.searchParams.get("mode") ?? "";
  if (!FHIR_ID.test(id) || !(DEPENDENCY_MODES as readonly string[]).includes(mode)) {
    return NextResponse.json({ code: "INVALID_INPUT" }, { status: 400 });
  }
  try {
    return NextResponse.json(await getChargeItemDefinitionDependenciesController(id, mode as DependencyMode));
  } catch (error) {
    const failure = toActionError(error, { action: "administration.charge-item-definitions.dependencies" });
    const status =
      failure.code === "UNAUTHENTICATED"
        ? 401
        : failure.code === "FORBIDDEN"
          ? 403
          : failure.code === "NOT_FOUND"
            ? 404
            : 502;
    return NextResponse.json(failure, { status });
  }
}


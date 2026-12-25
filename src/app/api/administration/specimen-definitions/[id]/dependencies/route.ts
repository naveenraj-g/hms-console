import { NextResponse, type NextRequest } from "next/server";
import { getSpecimenDefinitionDependenciesController } from "@/modules/administration/server/interface-adapters/specimen-definitions";
import { DEPENDENCY_MODES, type DependencyMode } from "@/modules/shared/entities/hierarchy";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/administration/specimen-definitions/<id>/dependencies?mode=delete: tests (ActivityDefinitions)
 * that still ask for this specimen definition.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const mode = request.nextUrl.searchParams.get("mode") ?? "";
  if (!ID.test(id) || !(DEPENDENCY_MODES as readonly string[]).includes(mode)) {
    return NextResponse.json({ code: "INVALID_INPUT" }, { status: 400 });
  }
  try {
    return NextResponse.json(await getSpecimenDefinitionDependenciesController(id, mode as DependencyMode));
  } catch (error) {
    const failure = toActionError(error, { action: "administration.specimen-definitions.dependencies" });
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


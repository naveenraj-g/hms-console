import { NextResponse, type NextRequest } from "next/server";
import { getActivityDefinitionDependenciesController } from "@/modules/administration/server/interface-adapters/activity-definitions";
import { DEPENDENCY_MODES, type DependencyMode } from "@/modules/shared/entities/hierarchy";
import { ACTIVITY_DEFINITION_ID } from "@/modules/administration/entities/activity-definition";
import { toActionError } from "@/modules/shared/server/errors";


/**
 * GET /api/administration/activity-definitions/<id>/dependencies?mode=delete: price definitions
 * that still point at this test.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const mode = request.nextUrl.searchParams.get("mode") ?? "";
  if (!ACTIVITY_DEFINITION_ID.test(id) || !(DEPENDENCY_MODES as readonly string[]).includes(mode)) {
    return NextResponse.json({ code: "INVALID_INPUT" }, { status: 400 });
  }
  try {
    return NextResponse.json(await getActivityDefinitionDependenciesController(id, mode as DependencyMode));
  } catch (error) {
    const failure = toActionError(error, { action: "administration.activity-definitions.dependencies" });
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


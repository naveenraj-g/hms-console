import { NextResponse, type NextRequest } from "next/server";
import { getOrganizationDependenciesController } from "@/modules/administration/server/interface-adapters/organizations";
import { DEPENDENCY_MODES, type DependencyMode } from "@/modules/shared/entities/hierarchy";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/**
 * GET /api/administration/organizations/<id>/dependencies?mode=deactivate|delete: what still depends on this organization, read
 * in one gateway request: the records that stop it from being turned off (`deactivate`: only the active ones) or
 * removed (`delete`: everything that points at it). The gateway checks the read permissions from the user's token.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const mode = request.nextUrl.searchParams.get("mode") ?? "";
  if (!ID.test(id) || !(DEPENDENCY_MODES as readonly string[]).includes(mode)) return NextResponse.json({ code: "INVALID_INPUT" }, { status: 400 });
  try {
    return NextResponse.json(await getOrganizationDependenciesController(id, mode as DependencyMode));
  } catch (error) {
    const failure = toActionError(error, { action: "administration.organizations.dependencies" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502 });
  }
}

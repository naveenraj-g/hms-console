import { NextResponse, type NextRequest } from "next/server";
import { viewActivityDefinitionController } from "@/modules/administration/server/interface-adapters/activity-definitions";
import { ACTIVITY_DEFINITION_ID } from "@/modules/administration/entities/activity-definition";
import { toActionError } from "@/modules/shared/server/errors";


/**
 * GET /api/administration/activity-definitions/<id>: one activity definition for the quick-view drawer,
 * as `{ entity, fhir }`. The gateway checks `activity_definition:read` from the signed-in user's token.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ACTIVITY_DEFINITION_ID.test(id)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    return NextResponse.json(await viewActivityDefinitionController(id));
  } catch (error) {
    const failure = toActionError(error, { action: "administration.activity-definitions.view" });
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

import { NextResponse, type NextRequest } from "next/server";
import { viewChargeItemDefinitionController } from "@/modules/administration/server/interface-adapters/charge-item-definitions";
import { FHIR_ID } from "@/modules/shared/entities/fhir";
import { toActionError } from "@/modules/shared/server/errors";


/**
 * GET /api/administration/charge-item-definitions/<id>: one charge item definition for the quick-view drawer,
 * as `{ entity, fhir }`. The gateway checks `charge_item_definition:read` from the signed-in user's token.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!FHIR_ID.test(id)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    return NextResponse.json(await viewChargeItemDefinitionController(id));
  } catch (error) {
    const failure = toActionError(error, { action: "administration.charge-item-definitions.view" });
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


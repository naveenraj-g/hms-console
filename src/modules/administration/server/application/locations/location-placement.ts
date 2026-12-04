import type { Actor } from "@/modules/shared/entities/auth/actor";
import { AppError, ValidationError } from "@/modules/shared/server/errors";
import { idFromReference } from "@/modules/shared/server/fhir/hierarchy";
import { PHYSICAL_TYPE_SYSTEM, canContainLocations, isAllowedParentType, physicalTypeCodeOf } from "../../../entities/location";
import type { LocationsService } from "../../domain/locations.service";

/** The form field the rules below report on (the "part of" picker). */
const FIELD = "partOf.reference";

const refuse = (message: string, key: string) => new ValidationError(message, { [FIELD]: [key] });

/** Where a location is being put: inside `parentReference` ("Location/12", empty for a top-level one). */
export interface LocationPlacement {
  /** Absent on create: a new location cannot be anyone's parent yet. */
  id?: string;
  parentReference: string;
  /** Code of the kind of place it is (`wa`, `ro`...), empty when not chosen. */
  physicalTypeCode: string;
  /** Whether the location itself will be active. */
  active: boolean;
}

/**
 * The rules for putting a location inside another, checked before anything is saved:
 *  - the parent must exist (a missing one is a mistake in the form, not "not found");
 *  - it cannot be inside itself or inside anything it contains (a loop);
 *  - an active location cannot sit inside one that is not active;
 *  - nothing can be inside a bed, and a kind of place only sits inside the kinds the policy allows
 *    (`ALLOWED_PARENT_PHYSICAL_TYPES`: a room in a ward, a bed in a room, a building in a site).
 * A top-level location has nothing to check. Errors are field errors on the "part of" field.
 */
export async function assertLocationPlacement(service: LocationsService, actor: Actor, placement: LocationPlacement): Promise<void> {
  if (!placement.parentReference) return;
  const parentId = idFromReference(placement.parentReference, "Location");
  if (!parentId) throw refuse("Part of must point at a location", "validation.invalidOption");
  if (placement.id && parentId === placement.id) throw refuse("A location cannot be part of itself", "validation.partOfCycle");

  let parent;
  try {
    parent = await service.get(actor, parentId);
  } catch (error) {
    // The gateway reports a missing record either as null (our NotFoundError) or as a NOT_FOUND answer: both mean the same.
    if (error instanceof AppError && error.code === "NOT_FOUND") throw refuse("The parent location does not exist", "validation.partOfNotFound");
    throw error;
  }

  if (placement.id && (await service.ancestorIds(actor, parentId)).includes(placement.id)) {
    throw refuse("A location cannot be placed inside one of its own descendants", "validation.partOfCycle");
  }
  if (placement.active && parent.status !== "active") throw refuse("An active location cannot be inside one that is not active", "validation.partOfInactive");

  const parentCode = physicalTypeCodeOf(parent.physicalType);
  if (!canContainLocations(parentCode)) throw refuse("Nothing can be inside a bed", "validation.partOfCannotContain");
  if (placement.physicalTypeCode && !isAllowedParentType(placement.physicalTypeCode, parentCode)) {
    throw refuse("This kind of place cannot be inside that kind of place", "validation.partOfTypeNotAllowed");
  }
}

/** The placement of a pasted FHIR Location (raw JSON): its `partOf.reference`, kind of place and whether it is active. */
export function placementFromFhir(resource: Record<string, unknown>): LocationPlacement {
  const partOf = resource.partOf as { reference?: unknown } | undefined;
  const coding = ((resource.physicalType as { coding?: { system?: unknown; code?: unknown }[] } | undefined)?.coding ?? []).filter((item) => typeof item.code === "string");
  const chosen = coding.find((item) => item.system === PHYSICAL_TYPE_SYSTEM) ?? coding[0];
  return {
    parentReference: typeof partOf?.reference === "string" ? partOf.reference : "",
    physicalTypeCode: typeof chosen?.code === "string" ? chosen.code : "",
    active: resource.status === undefined || resource.status === "active",
  };
}

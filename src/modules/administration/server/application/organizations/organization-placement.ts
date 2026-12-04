import type { Actor } from "@/modules/shared/entities/auth/actor";
import { AppError, ValidationError } from "@/modules/shared/server/errors";
import { idFromReference } from "@/modules/shared/server/fhir/hierarchy";
import type { OrganizationsService } from "../../domain/organizations.service";

/** The form field the rules below report on (the "part of" picker). */
const FIELD = "partOf.reference";

const refuse = (message: string, key: string) => new ValidationError(message, { [FIELD]: [key] });

/** Where an organization is being put: inside `parentReference` ("Organization/12", empty for a top-level one). */
export interface OrganizationPlacement {
  /** Absent on create: a new organization cannot be anyone's parent yet. */
  id?: string;
  parentReference: string;
  /** Whether the organization itself will be active. */
  active: boolean;
}

/**
 * The rules for putting an organization inside another, checked before anything is saved:
 *  - the parent must exist (a missing one is a mistake in the form, not "not found");
 *  - it cannot be inside itself or inside anything it contains (a loop: A in B in A);
 *  - an active organization cannot sit inside an inactive one.
 * A top-level organization (no parent) has nothing to check. Errors are field errors on the "part of" field.
 */
export async function assertOrganizationPlacement(service: OrganizationsService, actor: Actor, placement: OrganizationPlacement): Promise<void> {
  if (!placement.parentReference) return;
  const parentId = idFromReference(placement.parentReference, "Organization");
  if (!parentId) throw refuse("Part of must point at an organization", "validation.invalidOption");
  if (placement.id && parentId === placement.id) throw refuse("An organization cannot be part of itself", "validation.partOfCycle");

  let parent;
  try {
    parent = await service.get(actor, parentId);
  } catch (error) {
    // The gateway reports a missing record either as null (our NotFoundError) or as a NOT_FOUND answer: both mean the same.
    if (error instanceof AppError && error.code === "NOT_FOUND") throw refuse("The parent organization does not exist", "validation.partOfNotFound");
    throw error;
  }

  // The parent's own chain of parents: if this organization is in it, the new link would close a loop.
  if (placement.id && (await service.ancestorIds(actor, parentId)).includes(placement.id)) {
    throw refuse("An organization cannot be placed inside one of its own descendants", "validation.partOfCycle");
  }
  if (placement.active && !parent.active) throw refuse("An active organization cannot be inside an inactive one", "validation.partOfInactive");
}

/** The placement of a pasted FHIR Organization (raw JSON): its `partOf.reference` and whether it is active. */
export function placementFromFhir(resource: Record<string, unknown>): OrganizationPlacement {
  const partOf = resource.partOf as { reference?: unknown } | undefined;
  return { parentReference: typeof partOf?.reference === "string" ? partOf.reference : "", active: resource.active !== false };
}

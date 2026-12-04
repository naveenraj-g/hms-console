import "server-only";

import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import { getActor } from "@/modules/shared/server/auth/actor";
import type { DependencyMode, DependencyReport, HierarchyContext, HierarchyPage } from "@/modules/shared/entities/hierarchy";
import type { Location, LocationTreeNode, TLocationForm, TLocationUpdate } from "../../../entities/location";
import type { LocationOption } from "../../domain/locations.service";
import { administration } from "../../di";

/** Entry point for the create action: validated form in, `{ id, name }` out. */
export async function createLocationController(form: TLocationForm): Promise<{ id: string; name: string }> {
  const created = await administration("CreateLocation")(await getActor(), form);
  return { id: created.id, name: created.name };
}

/** Entry point for the update action: the edited form (with the id) in, `{ id, name }` out. */
export async function updateLocationController({ id, ...form }: TLocationUpdate): Promise<{ id: string; name: string }> {
  const updated = await administration("UpdateLocation")(await getActor(), id, form);
  return { id: updated.id, name: updated.name };
}

/** Entry point for the delete action. */
export async function deleteLocationController(id: string): Promise<{ id: string }> {
  await administration("DeleteLocation")(await getActor(), id);
  return { id };
}

/** Entry point for the edit page: one location, in the shape the form edits. */
export async function getLocationController(id: string): Promise<Location> {
  return administration("GetLocation")(await getActor(), id);
}

/**
 * Entry point for the "part of" picker (search as you type): active locations that may hold the record, found by name.
 * `excludeId` is the record being edited (it and what is inside it are left out); `childTypeCode` is the kind of place
 * being created or edited (only the kinds it may sit inside are offered).
 */
export async function searchLocationOptionsController(text: string, options: { excludeId?: string; childTypeCode?: string } = {}): Promise<LocationOption[]> {
  return administration("SearchLocationOptions")(await getActor(), { search: text, ...options });
}

/** Entry point for the quick-view drawer: one location, and its FHIR JSON. */
export async function viewLocationController(id: string): Promise<ResourceView<Location>> {
  return administration("ViewLocation")(await getActor(), id);
}

/** Entry point for the "create from FHIR JSON" action: the pasted text in, `{ id }` out. */
export async function createLocationFromJsonController(json: string): Promise<{ id: string }> {
  const created = await administration("CreateLocationFromJson")(await getActor(), json);
  return { id: created.id };
}

/** Entry point for the tree: one page of the locations directly inside `parentId` (the top-level ones when null). */
export async function listLocationChildrenController(parentId: string | null, offset: number): Promise<HierarchyPage<LocationTreeNode>> {
  return administration("ListLocationChildren")(await getActor(), parentId, offset);
}

/** Entry point for the location screen: one location, its FHIR JSON, its chain of parents and what is inside it. */
export async function getLocationContextController(id: string): Promise<HierarchyContext<Location, LocationTreeNode>> {
  return administration("GetLocationContext")(await getActor(), id);
}

/** Entry point for the dependency check: what still depends on a location (stops it being switched off or deleted). */
export async function getLocationDependenciesController(id: string, mode: DependencyMode): Promise<DependencyReport> {
  return administration("GetLocationDependencies")(await getActor(), id, mode);
}

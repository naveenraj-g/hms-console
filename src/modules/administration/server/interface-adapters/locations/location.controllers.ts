import "server-only";

import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import { getActor } from "@/modules/shared/server/auth/actor";
import type { Location, TLocationForm, TLocationUpdate } from "../../../entities/location";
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

/** Entry point for the "part of" picker (search as you type). */
export async function searchLocationOptionsController(text: string): Promise<LocationOption[]> {
  return administration("SearchLocationOptions")(await getActor(), text);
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

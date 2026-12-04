import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { Endpoint, TEndpointForm, TEndpointUpdate } from "../../../entities/endpoint";
import { administration } from "../../di";
import { endpointLabel } from "./endpoint.presenter";
import type { EndpointOption } from "./endpoint.option";

/** Entry point for the create action: validated form in, `{ id, label }` out. */
export async function createEndpointController(form: TEndpointForm): Promise<{ id: string; label: string }> {
  const created = await administration("CreateEndpoint")(await getActor(), form);
  return { id: created.id, label: endpointLabel(created) };
}

/** Entry point for the update action: the edited form (with the id) in, `{ id, label }` out. */
export async function updateEndpointController({ id, ...form }: TEndpointUpdate): Promise<{ id: string; label: string }> {
  const updated = await administration("UpdateEndpoint")(await getActor(), id, form);
  return { id: updated.id, label: endpointLabel(updated) };
}

/** Entry point for the delete action. */
export async function deleteEndpointController(id: string): Promise<{ id: string }> {
  await administration("DeleteEndpoint")(await getActor(), id);
  return { id };
}

/** Entry point for the edit page: one endpoint, in the shape the form edits. */
export async function getEndpointController(id: string): Promise<Endpoint> {
  return administration("GetEndpoint")(await getActor(), id);
}

/** Entry point for the "endpoint" picker (search as you type). */
export async function searchEndpointOptionsController(text: string): Promise<EndpointOption[]> {
  return administration("SearchEndpointOptions")(await getActor(), text);
}

/** Entry point for the "create from FHIR JSON" action: the pasted text in, `{ id }` out. */
export async function createEndpointFromJsonController(json: string): Promise<{ id: string }> {
  const created = await administration("CreateEndpointFromJson")(await getActor(), json);
  return { id: created.id };
}

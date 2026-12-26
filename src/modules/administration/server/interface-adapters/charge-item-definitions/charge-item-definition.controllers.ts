import "server-only";

import type { DependencyMode, DependencyReport } from "@/modules/shared/entities/hierarchy";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import { getActor } from "@/modules/shared/server/auth/actor";
import type {
  ChargeItemDefinition,
  TChargeItemDefinitionForm,
  TChargeItemDefinitionUpdate,
} from "../../../entities/charge-item-definition";
import { administration } from "../../di";

const nameOf = (item: ChargeItemDefinition) => item.title || item.name || item.id;

/** Entry point for the create action: validated form in, `{ id, name }` out. */
export async function createChargeItemDefinitionController(
  form: TChargeItemDefinitionForm,
): Promise<{ id: string; name: string }> {
  const created = await administration("CreateChargeItemDefinition")(await getActor(), form);
  return { id: created.id, name: nameOf(created) };
}

/** Entry point for the update action: the edited form (with the id) in, `{ id, name }` out. */
export async function updateChargeItemDefinitionController({
  id,
  ...form
}: TChargeItemDefinitionUpdate): Promise<{ id: string; name: string }> {
  const updated = await administration("UpdateChargeItemDefinition")(await getActor(), id, form);
  return { id: updated.id, name: nameOf(updated) };
}

/** Entry point for the delete action. */
export async function deleteChargeItemDefinitionController(id: string): Promise<{ id: string }> {
  await administration("DeleteChargeItemDefinition")(await getActor(), id);
  return { id };
}

/** Entry point for the edit page: one charge item definition, in the shape the form edits. */
export async function getChargeItemDefinitionController(id: string): Promise<ChargeItemDefinition> {
  return administration("GetChargeItemDefinition")(await getActor(), id);
}

/** Entry point for the quick-view drawer: one charge item definition, and its FHIR JSON. */
export async function viewChargeItemDefinitionController(
  id: string,
): Promise<ResourceView<ChargeItemDefinition>> {
  return administration("ViewChargeItemDefinition")(await getActor(), id);
}

/** Entry point for the "create from FHIR JSON" action: the pasted text in, `{ id }` out. */
export async function createChargeItemDefinitionFromJsonController(json: string): Promise<{ id: string }> {
  const created = await administration("CreateChargeItemDefinitionFromJson")(await getActor(), json);
  return { id: created.id };
}

/** Entry point for the check before a delete: an active price has to be retired first. */
export async function getChargeItemDefinitionDependenciesController(id: string, mode: DependencyMode): Promise<DependencyReport> {
  return administration("GetChargeItemDefinitionDependencies")(await getActor(), id, mode);
}

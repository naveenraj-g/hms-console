import "server-only";

import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import { getActor } from "@/modules/shared/server/auth/actor";
import type {
  PlanDefinition,
  TPlanDefinitionForm,
  TPlanDefinitionUpdate,
} from "../../../entities/plan-definition";
import { administration } from "../../di";

const nameOf = (item: PlanDefinition) => item.title || item.name || item.id;

/** Entry point for the create action: validated form in, `{ id, name }` out. */
export async function createPlanDefinitionController(
  form: TPlanDefinitionForm,
): Promise<{ id: string; name: string }> {
  const created = await administration("CreatePlanDefinition")(await getActor(), form);
  return { id: created.id, name: nameOf(created) };
}

/** Entry point for the update action: the edited form (with the id) in, `{ id, name }` out. */
export async function updatePlanDefinitionController({
  id,
  ...form
}: TPlanDefinitionUpdate): Promise<{ id: string; name: string }> {
  const updated = await administration("UpdatePlanDefinition")(await getActor(), id, form);
  return { id: updated.id, name: nameOf(updated) };
}

/** Entry point for the delete action. */
export async function deletePlanDefinitionController(id: string): Promise<{ id: string }> {
  await administration("DeletePlanDefinition")(await getActor(), id);
  return { id };
}

/** Entry point for the edit page: one plan definition, in the shape the form edits. */
export async function getPlanDefinitionController(id: string): Promise<PlanDefinition> {
  return administration("GetPlanDefinition")(await getActor(), id);
}

/** Entry point for the quick-view drawer: one plan definition, and its FHIR JSON. */
export async function viewPlanDefinitionController(id: string): Promise<ResourceView<PlanDefinition>> {
  return administration("ViewPlanDefinition")(await getActor(), id);
}

/** Entry point for the "create from FHIR JSON" action: the pasted text in, `{ id }` out. */
export async function createPlanDefinitionFromJsonController(json: string): Promise<{ id: string }> {
  const created = await administration("CreatePlanDefinitionFromJson")(await getActor(), json);
  return { id: created.id };
}

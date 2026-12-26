import "server-only";

import type { DependencyMode, DependencyReport } from "@/modules/shared/entities/hierarchy";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import { getActor } from "@/modules/shared/server/auth/actor";
import type {
  ActivityDefinition,
  TActivityDefinitionForm,
  TActivityDefinitionUpdate,
} from "../../../entities/activity-definition";
import { administration } from "../../di";

const nameOf = (item: ActivityDefinition) => item.title || item.name || item.id;

/** Entry point for the create action: validated form in, `{ id, name }` out. */
export async function createActivityDefinitionController(
  form: TActivityDefinitionForm,
): Promise<{ id: string; name: string }> {
  const created = await administration("CreateActivityDefinition")(await getActor(), form);
  return { id: created.id, name: nameOf(created) };
}

/** Entry point for the update action: the edited form (with the id) in, `{ id, name }` out. */
export async function updateActivityDefinitionController({
  id,
  ...form
}: TActivityDefinitionUpdate): Promise<{ id: string; name: string }> {
  const updated = await administration("UpdateActivityDefinition")(await getActor(), id, form);
  return { id: updated.id, name: nameOf(updated) };
}

/** Entry point for the delete action. */
export async function deleteActivityDefinitionController(id: string): Promise<{ id: string }> {
  await administration("DeleteActivityDefinition")(await getActor(), id);
  return { id };
}

/** Entry point for the edit page: one activity definition, in the shape the form edits. */
export async function getActivityDefinitionController(id: string): Promise<ActivityDefinition> {
  return administration("GetActivityDefinition")(await getActor(), id);
}

/** Entry point for the quick-view drawer: one activity definition, and its FHIR JSON. */
export async function viewActivityDefinitionController(id: string): Promise<ResourceView<ActivityDefinition>> {
  return administration("ViewActivityDefinition")(await getActor(), id);
}

/** Entry point for the "create from FHIR JSON" action: the pasted text in, `{ id }` out. */
export async function createActivityDefinitionFromJsonController(json: string): Promise<{ id: string }> {
  const created = await administration("CreateActivityDefinitionFromJson")(await getActor(), json);
  return { id: created.id };
}

/** Entry point for the dependency check before a delete: what still points at this test. */
export async function getActivityDefinitionDependenciesController(id: string, mode: DependencyMode): Promise<DependencyReport> {
  return administration("GetActivityDefinitionDependencies")(await getActor(), id, mode);
}

/** Entry point for the "linked tests" picker of a price definition: the first tests whose title, name or code contains `text`. */
export async function searchActivityDefinitionOptionsController(text: string): Promise<{ reference: string; name: string }[]> {
  const page = await administration("ListActivityDefinitions")(await getActor(), { search: text, statuses: [], page: 1, pageSize: 10 });
  return page.items.map((item) => ({ reference: `ActivityDefinition/${item.id}`, name: nameOf(item) }));
}

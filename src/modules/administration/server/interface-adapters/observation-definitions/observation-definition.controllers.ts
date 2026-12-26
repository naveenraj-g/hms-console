import "server-only";

import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { DependencyMode, DependencyReport } from "@/modules/shared/entities/hierarchy";
import { getActor } from "@/modules/shared/server/auth/actor";
import type {
  ObservationDefinition,
  TObservationDefinitionForm,
  TObservationDefinitionUpdate,
} from "../../../entities/observation-definition";
import { administration } from "../../di";

const nameOf = (item: ObservationDefinition) =>
  item.preferredReportName || item.code.text || item.code.coding[0]?.display || item.code.coding[0]?.code || item.id;

/** Entry point for the create action: validated form in, `{ id, name }` out. */
export async function createObservationDefinitionController(
  form: TObservationDefinitionForm,
): Promise<{ id: string; name: string }> {
  const created = await administration("CreateObservationDefinition")(await getActor(), form);
  return { id: created.id, name: nameOf(created) };
}

/** Entry point for the update action: the edited form (with the id) in, `{ id, name }` out. */
export async function updateObservationDefinitionController({
  id,
  ...form
}: TObservationDefinitionUpdate): Promise<{ id: string; name: string }> {
  const updated = await administration("UpdateObservationDefinition")(await getActor(), id, form);
  return { id: updated.id, name: nameOf(updated) };
}

/** Entry point for the delete action. */
export async function deleteObservationDefinitionController(id: string): Promise<{ id: string }> {
  await administration("DeleteObservationDefinition")(await getActor(), id);
  return { id };
}

/** Entry point for the edit page: one observation definition, in the shape the form edits. */
export async function getObservationDefinitionController(id: string): Promise<ObservationDefinition> {
  return administration("GetObservationDefinition")(await getActor(), id);
}

/** Entry point for the quick-view drawer: one observation definition, and its FHIR JSON. */
export async function viewObservationDefinitionController(
  id: string,
): Promise<ResourceView<ObservationDefinition>> {
  return administration("ViewObservationDefinition")(await getActor(), id);
}

/** Entry point for the "create from FHIR JSON" action: the pasted text in, `{ id }` out. */
export async function createObservationDefinitionFromJsonController(json: string): Promise<{ id: string }> {
  const created = await administration("CreateObservationDefinitionFromJson")(await getActor(), json);
  return { id: created.id };
}

/** Entry point for the dependency check: the tests that still ask for this definition's result. */
export async function getObservationDefinitionDependenciesController(id: string, mode: DependencyMode): Promise<DependencyReport> {
  return administration("GetObservationDefinitionDependencies")(await getActor(), id, mode);
}

/** Entry point for the "result requirement" picker of a test: the first result fields whose name or code contains `text`. */
export async function searchObservationDefinitionOptionsController(text: string): Promise<{ reference: string; name: string }[]> {
  const page = await administration("ListObservationDefinitions")(await getActor(), { search: text, dataTypes: [], page: 1, pageSize: 10 });
  return page.items.map((item) => ({ reference: `ObservationDefinition/${item.id}`, name: nameOf(item) }));
}

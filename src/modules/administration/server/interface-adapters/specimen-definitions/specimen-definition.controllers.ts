import "server-only";

import type { DependencyMode, DependencyReport } from "@/modules/shared/entities/hierarchy";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import { getActor } from "@/modules/shared/server/auth/actor";
import type {
  SpecimenDefinition,
  TSpecimenDefinitionForm,
  TSpecimenDefinitionUpdate,
} from "../../../entities/specimen-definition";
import { administration } from "../../di";

const nameOf = (item: SpecimenDefinition) =>
  item.typeCollected.text ||
  item.typeCollected.coding[0]?.display ||
  item.typeCollected.coding[0]?.code ||
  item.identifier.value ||
  item.id;

/** Entry point for the create action: validated form in, `{ id, name }` out. */
export async function createSpecimenDefinitionController(
  form: TSpecimenDefinitionForm,
): Promise<{ id: string; name: string }> {
  const created = await administration("CreateSpecimenDefinition")(await getActor(), form);
  return { id: created.id, name: nameOf(created) };
}

/** Entry point for the update action: the edited form (with the id) in, `{ id, name }` out. */
export async function updateSpecimenDefinitionController({
  id,
  ...form
}: TSpecimenDefinitionUpdate): Promise<{ id: string; name: string }> {
  const updated = await administration("UpdateSpecimenDefinition")(await getActor(), id, form);
  return { id: updated.id, name: nameOf(updated) };
}

/** Entry point for the delete action. */
export async function deleteSpecimenDefinitionController(id: string): Promise<{ id: string }> {
  await administration("DeleteSpecimenDefinition")(await getActor(), id);
  return { id };
}

/** Entry point for the delete dependency check. */
export async function getSpecimenDefinitionDependenciesController(
  id: string,
  mode: DependencyMode,
): Promise<DependencyReport> {
  return administration("GetSpecimenDefinitionDependencies")(await getActor(), id, mode);
}

/** Entry point for the edit page: one specimen definition, in the shape the form edits. */
export async function getSpecimenDefinitionController(id: string): Promise<SpecimenDefinition> {
  return administration("GetSpecimenDefinition")(await getActor(), id);
}

/** Entry point for the quick-view drawer: one specimen definition, and its FHIR JSON. */
export async function viewSpecimenDefinitionController(id: string): Promise<ResourceView<SpecimenDefinition>> {
  return administration("ViewSpecimenDefinition")(await getActor(), id);
}

/** Entry point for the "create from FHIR JSON" action: the pasted text in, `{ id }` out. */
export async function createSpecimenDefinitionFromJsonController(json: string): Promise<{ id: string }> {
  const created = await administration("CreateSpecimenDefinitionFromJson")(await getActor(), json);
  return { id: created.id };
}

/** Entry point for the "specimen requirement" picker of a test: the first sample types whose name contains `text`. */
export async function searchSpecimenDefinitionOptionsController(text: string): Promise<{ reference: string; name: string }[]> {
  const page = await administration("ListSpecimenDefinitions")(await getActor(), { search: text, page: 1, pageSize: 10 });
  return page.items.map((item) => ({ reference: `SpecimenDefinition/${item.id}`, name: nameOf(item) }));
}

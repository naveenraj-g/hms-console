import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { Coverage, TCoverageForm, TCoverageUpdate } from "../../../entities/coverage";
import { patients } from "../../di";
import { coverageLabel } from "./coverage.presenter";

/** Entry point for the create action: validated form in, `{ id, label }` out. */
export async function createCoverageController(form: TCoverageForm): Promise<{ id: string; label: string }> {
  const created = await patients("CreateCoverage")(await getActor(), form);
  return { id: created.id, label: coverageLabel(created) };
}

/** Entry point for the update action: the edited form (with the id) in, `{ id, label }` out. */
export async function updateCoverageController({ id, ...form }: TCoverageUpdate): Promise<{ id: string; label: string }> {
  const updated = await patients("UpdateCoverage")(await getActor(), id, form);
  return { id: updated.id, label: coverageLabel(updated) };
}

/** Entry point for the delete action. */
export async function deleteCoverageController(id: string): Promise<{ id: string }> {
  await patients("DeleteCoverage")(await getActor(), id);
  return { id };
}

/** Entry point for the edit page: one coverage, in the shape the form edits. */
export async function getCoverageController(id: string): Promise<Coverage> {
  return patients("GetCoverage")(await getActor(), id);
}

/** Entry point for the "create from FHIR JSON" action: the pasted text in, `{ id }` out. */
export async function createCoverageFromJsonController(json: string): Promise<{ id: string }> {
  const created = await patients("CreateCoverageFromJson")(await getActor(), json);
  return { id: created.id };
}

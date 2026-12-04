import "server-only";

import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import { getActor } from "@/modules/shared/server/auth/actor";
import type { DocumentReference, TDocumentReferenceForm, TDocumentReferenceUpdate } from "../../../entities/document-reference";
import { patients } from "../../di";
import { documentReferenceLabel } from "./document-reference.presenter";

/** Entry point for the create action: validated form in, `{ id, label }` out. */
export async function createDocumentReferenceController(form: TDocumentReferenceForm): Promise<{ id: string; label: string }> {
  const created = await patients("CreateDocumentReference")(await getActor(), form);
  return { id: created.id, label: documentReferenceLabel(created) };
}

/** Entry point for the update action: the edited form (with the id) in, `{ id, label }` out. */
export async function updateDocumentReferenceController({ id, ...form }: TDocumentReferenceUpdate): Promise<{ id: string; label: string }> {
  const updated = await patients("UpdateDocumentReference")(await getActor(), id, form);
  return { id: updated.id, label: documentReferenceLabel(updated) };
}

/** Entry point for the delete action. */
export async function deleteDocumentReferenceController(id: string): Promise<{ id: string }> {
  await patients("DeleteDocumentReference")(await getActor(), id);
  return { id };
}

/** Entry point for the edit page: one documentReference, in the shape the form edits. */
export async function getDocumentReferenceController(id: string): Promise<DocumentReference> {
  return patients("GetDocumentReference")(await getActor(), id);
}

/** Entry point for the quick-view drawer: one document reference, and its FHIR JSON. */
export async function viewDocumentReferenceController(id: string): Promise<ResourceView<DocumentReference>> {
  return patients("ViewDocumentReference")(await getActor(), id);
}

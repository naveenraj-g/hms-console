import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DocumentReference, TDocumentReferenceForm } from "../../../entities/document-reference";
import type { DocumentReferencesService } from "../../domain/document-references.service";
import { normaliseDocumentReference } from "./normalise-document-reference";

/** Updates a documentReference with everything the form holds; elements left empty are removed from the record. */
export const updateDocumentReferenceUseCase =
  (service: DocumentReferencesService) =>
  (actor: Actor, id: string, command: TDocumentReferenceForm): Promise<DocumentReference> =>
    service.update(actor, id, normaliseDocumentReference(command));

export type UpdateDocumentReference = ReturnType<typeof updateDocumentReferenceUseCase>;

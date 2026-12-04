import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DocumentReferencesService } from "../../domain/document-references.service";

/** Deletes a documentReference. The FHIR server decides whether it may go (for example it refuses while others point at it). */
export const deleteDocumentReferenceUseCase =
  (service: DocumentReferencesService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeleteDocumentReference = ReturnType<typeof deleteDocumentReferenceUseCase>;

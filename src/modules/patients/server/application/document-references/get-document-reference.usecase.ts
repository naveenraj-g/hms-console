import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DocumentReference } from "../../../entities/document-reference";
import type { DocumentReferencesService } from "../../domain/document-references.service";

/** One documentReference by id (NOT_FOUND when it does not exist). */
export const getDocumentReferenceUseCase =
  (service: DocumentReferencesService) =>
  (actor: Actor, id: string): Promise<DocumentReference> =>
    service.get(actor, id);

export type GetDocumentReference = ReturnType<typeof getDocumentReferenceUseCase>;

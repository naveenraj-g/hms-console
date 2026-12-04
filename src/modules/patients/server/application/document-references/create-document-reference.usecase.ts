import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DocumentReference, TDocumentReferenceForm } from "../../../entities/document-reference";
import type { DocumentReferencesService } from "../../domain/document-references.service";
import { normaliseDocumentReference } from "./normalise-document-reference";

/** Creates a documentReference (see `normaliseDocumentReference` for the rules applied first). */
export const createDocumentReferenceUseCase =
  (service: DocumentReferencesService) =>
  (actor: Actor, command: TDocumentReferenceForm): Promise<DocumentReference> =>
    service.create(actor, normaliseDocumentReference(command));

export type CreateDocumentReference = ReturnType<typeof createDocumentReferenceUseCase>;

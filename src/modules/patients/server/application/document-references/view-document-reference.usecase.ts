import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { DocumentReference } from "../../../entities/document-reference";
import type { DocumentReferencesService } from "../../domain/document-references.service";

/** One document reference for the quick-view drawer: the record and its FHIR JSON (NOT_FOUND when it does not exist). */
export const viewDocumentReferenceUseCase =
  (service: DocumentReferencesService) =>
  (actor: Actor, id: string): Promise<ResourceView<DocumentReference>> =>
    service.view(actor, id);

export type ViewDocumentReference = ReturnType<typeof viewDocumentReferenceUseCase>;

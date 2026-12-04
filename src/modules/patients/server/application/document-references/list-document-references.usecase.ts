import type { Actor } from "@/modules/shared/entities/auth/actor";
import { boundedQuery, type ListQuery, type Page } from "@/modules/shared/server/fhir/resource-service";
import type { DocumentReference } from "../../../entities/document-reference";
import type { DocumentReferencesService, DocumentReferenceSortField } from "../../domain/document-references.service";

/** Lists documentReferences; the search text is trimmed and the page and page size are kept within bounds. */
export const listDocumentReferencesUseCase =
  (service: DocumentReferencesService) =>
  (actor: Actor, query: ListQuery<DocumentReferenceSortField>): Promise<Page<DocumentReference>> =>
    service.list(actor, boundedQuery(query));

export type ListDocumentReferences = ReturnType<typeof listDocumentReferencesUseCase>;

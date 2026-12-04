import type { ResourceService, ViewableResource } from "@/modules/shared/server/fhir/resource-service";
import type { DocumentReference, TDocumentReferenceForm } from "../../entities/document-reference";

export type DocumentReferenceSortField = "date" | "lastUpdated";

/** What the application needs from DocumentReference data (the "port"); the tenant comes from the actor's token. */
export type DocumentReferencesService = ResourceService<DocumentReference, TDocumentReferenceForm, DocumentReferenceSortField> & ViewableResource<DocumentReference>;

import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { listPage, toListQuery } from "@/modules/shared/server/fhir/resource-service";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { documentReferencesQueryConfig, type DocumentReferenceRow } from "../../../entities/document-reference";
import type { DocumentReferenceSortField } from "../../domain/document-references.service";
import { patients } from "../../di/patients.container";
import { toDocumentReferenceRow } from "./document-reference.presenter";

export interface DocumentReferencesPage {
  rows: DocumentReferenceRow[];
  /** DocumentReferences matching the query, across all pages. */
  rowCount: number;
}

/** Entry point for a page: one page of documentReferences, already filtered and sorted by the FHIR server. */
export async function listDocumentReferencesController(query: TableQuery): Promise<DocumentReferencesPage> {
  const actor = await getActor();
  const list = patients("ListDocumentReferences");
  const page = await listPage((q) => list(actor, q), toListQuery<DocumentReferenceSortField>(query, documentReferencesQueryConfig));
  return { rows: page.items.map(toDocumentReferenceRow), rowCount: page.total };
}

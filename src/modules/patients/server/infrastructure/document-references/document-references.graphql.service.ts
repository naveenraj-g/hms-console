import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { ListQuery, Page } from "@/modules/shared/server/fhir/resource-service";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { DocumentReference, TDocumentReferenceForm } from "../../../entities/document-reference";
import type { DocumentReferencesService, DocumentReferenceSortField } from "../../domain/document-references.service";
import { createDocumentReference, deleteDocumentReference, getDocumentReference, searchDocumentReferences, updateDocumentReference } from "./document-reference.documents";
import { FIELD_MAP, searchParams, sortParam, toDocumentReference, toFhirInput, toFhirPatch } from "./document-reference.mapper";

/** DocumentReferences from the FHIR gateway over GraphQL: knows the documents and the FHIR mapping, nothing about pages or forms. */
export class DocumentReferencesGraphqlService implements DocumentReferencesService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListQuery<DocumentReferenceSortField>): Promise<Page<DocumentReference>> {
    const params = searchParams(query);
    const data = await this.gateway.execute(
      searchDocumentReferences({
        params: params.length > 0 ? params : undefined,
        count: query.pageSize,
        offset: (query.page - 1) * query.pageSize,
        sort: sortParam(query.sort),
      }),
      actor,
    );
    const result = data.searchFhirDocumentReferences;
    return { items: result.documentReferences.map(toDocumentReference), total: result.total ?? result.documentReferences.length };
  }

  async get(actor: Actor, id: string): Promise<DocumentReference> {
    const data = await this.gateway.execute(getDocumentReference(id), actor);
    if (!data.getFhirDocumentReference) throw new NotFoundError();
    return toDocumentReference(data.getFhirDocumentReference);
  }

  async view(actor: Actor, id: string): Promise<ResourceView<DocumentReference>> {
    const data = await this.gateway.execute(getDocumentReference(id), actor);
    const node = data.getFhirDocumentReference;
    if (!node) throw new NotFoundError();
    return { entity: toDocumentReference(node), fhir: toFhirJson("DocumentReference", node) };
  }

  async create(actor: Actor, command: TDocumentReferenceForm): Promise<DocumentReference> {
    const data = await this.gateway.execute(createDocumentReference(toFhirInput(command)), actor, { fieldMap: FIELD_MAP });
    return toDocumentReference(data.createFhirDocumentReference);
  }

  async update(actor: Actor, id: string, command: TDocumentReferenceForm): Promise<DocumentReference> {
    const data = await this.gateway.execute(updateDocumentReference(id, toFhirPatch(command)), actor, { fieldMap: FIELD_MAP });
    return toDocumentReference(data.updateFhirDocumentReference);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deleteDocumentReference(id), actor);
  }
}

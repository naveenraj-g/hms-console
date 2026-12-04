import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listDocumentReferencesUseCase,
  getDocumentReferenceUseCase,
  createDocumentReferenceUseCase,
  updateDocumentReferenceUseCase,
  deleteDocumentReferenceUseCase,
  viewDocumentReferenceUseCase,
} from "../../../application/document-references";
import { DocumentReferencesGraphqlService } from "../../../infrastructure/document-references";
import type { PatientsRegistry } from "../../types";

/** DocumentReferences: the service (built on the gateway client), then each use case with the service it needs. */
export function registerDocumentReferencesModule(container: TypedContainer<PatientsRegistry>) {
  container.bind("DocumentReferencesService").toClass(DocumentReferencesGraphqlService, ["GraphQLClient"]);
  container.bind("ListDocumentReferences").toHigherOrderFunction(listDocumentReferencesUseCase, ["DocumentReferencesService"]);
  container.bind("GetDocumentReference").toHigherOrderFunction(getDocumentReferenceUseCase, ["DocumentReferencesService"]);
  container.bind("CreateDocumentReference").toHigherOrderFunction(createDocumentReferenceUseCase, ["DocumentReferencesService"]);
  container.bind("UpdateDocumentReference").toHigherOrderFunction(updateDocumentReferenceUseCase, ["DocumentReferencesService"]);
  container.bind("DeleteDocumentReference").toHigherOrderFunction(deleteDocumentReferenceUseCase, ["DocumentReferencesService"]);
  container.bind("ViewDocumentReference").toHigherOrderFunction(viewDocumentReferenceUseCase, ["DocumentReferencesService"]);
}

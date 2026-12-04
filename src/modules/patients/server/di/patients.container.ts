import "server-only";

import { createContainer } from "@evyweb/ioctopus";
import { graphQLClient, type GraphQLClient } from "@/modules/shared/server/graphql";
import { listPatientsUseCase, type ListPatients } from "../application/patients/list-patients.usecase";
import { getPatientUseCase, type GetPatient } from "../application/patients/get-patient.usecase";
import { createPatientUseCase, type CreatePatient } from "../application/patients/create-patient.usecase";
import { updatePatientUseCase, type UpdatePatient } from "../application/patients/update-patient.usecase";
import { deletePatientUseCase, type DeletePatient } from "../application/patients/delete-patient.usecase";
import { searchPatientOptionsUseCase, type SearchPatientOptions } from "../application/patients/search-patients.usecase";
import type { PatientsService } from "../domain/patients.service";
import { PatientsGraphqlService } from "../infrastructure/patients/patients.graphql.service";
import { listCoveragesUseCase, type ListCoverages } from "../application/coverages/list-coverages.usecase";
import { getCoverageUseCase, type GetCoverage } from "../application/coverages/get-coverage.usecase";
import { createCoverageUseCase, type CreateCoverage } from "../application/coverages/create-coverage.usecase";
import { updateCoverageUseCase, type UpdateCoverage } from "../application/coverages/update-coverage.usecase";
import { deleteCoverageUseCase, type DeleteCoverage } from "../application/coverages/delete-coverage.usecase";
import type { CoveragesService } from "../domain/coverages.service";
import { CoveragesGraphqlService } from "../infrastructure/coverages/coverages.graphql.service";
import { listDocumentReferencesUseCase, type ListDocumentReferences } from "../application/document-references/list-document-references.usecase";
import { getDocumentReferenceUseCase, type GetDocumentReference } from "../application/document-references/get-document-reference.usecase";
import { createDocumentReferenceUseCase, type CreateDocumentReference } from "../application/document-references/create-document-reference.usecase";
import { updateDocumentReferenceUseCase, type UpdateDocumentReference } from "../application/document-references/update-document-reference.usecase";
import { deleteDocumentReferenceUseCase, type DeleteDocumentReference } from "../application/document-references/delete-document-reference.usecase";
import type { DocumentReferencesService } from "../domain/document-references.service";
import { DocumentReferencesGraphqlService } from "../infrastructure/document-references/document-references.graphql.service";

/**
 * Everything this module can resolve, by name. Typed: a wrong name or a wrong dependency is a compile
 * error. The container is per module (not one global file listing every resource), so a module can be
 * worked on, tested or moved on its own. Nothing here is per request: services and use cases are
 * stateless, and the actor (token, request id) is passed to each call.
 */
interface PatientsRegistry {
  GraphQLClient: GraphQLClient;
  ListPatients: ListPatients;
  GetPatient: GetPatient;
  CreatePatient: CreatePatient;
  UpdatePatient: UpdatePatient;
  DeletePatient: DeletePatient;
  SearchPatientOptions: SearchPatientOptions;
  PatientsService: PatientsService;
  ListCoverages: ListCoverages;
  GetCoverage: GetCoverage;
  CreateCoverage: CreateCoverage;
  UpdateCoverage: UpdateCoverage;
  DeleteCoverage: DeleteCoverage;
  CoveragesService: CoveragesService;
  ListDocumentReferences: ListDocumentReferences;
  GetDocumentReference: GetDocumentReference;
  CreateDocumentReference: CreateDocumentReference;
  UpdateDocumentReference: UpdateDocumentReference;
  DeleteDocumentReference: DeleteDocumentReference;
  DocumentReferencesService: DocumentReferencesService;
}

const container = createContainer<PatientsRegistry>();

// Infrastructure: the shared gateway client, and the services built on it.
container.bind("GraphQLClient").toValue(graphQLClient);

// Each resource: its service (on the gateway client), then its use cases (each receives the service it needs).
container.bind("DocumentReferencesService").toClass(DocumentReferencesGraphqlService, ["GraphQLClient"]);
container.bind("CoveragesService").toClass(CoveragesGraphqlService, ["GraphQLClient"]);
container.bind("PatientsService").toClass(PatientsGraphqlService, ["GraphQLClient"]);
container.bind("ListPatients").toHigherOrderFunction(listPatientsUseCase, ["PatientsService"]);
container.bind("GetPatient").toHigherOrderFunction(getPatientUseCase, ["PatientsService"]);
container.bind("CreatePatient").toHigherOrderFunction(createPatientUseCase, ["PatientsService"]);
container.bind("UpdatePatient").toHigherOrderFunction(updatePatientUseCase, ["PatientsService"]);
container.bind("DeletePatient").toHigherOrderFunction(deletePatientUseCase, ["PatientsService"]);
container.bind("SearchPatientOptions").toHigherOrderFunction(searchPatientOptionsUseCase, ["PatientsService"]);
container.bind("ListCoverages").toHigherOrderFunction(listCoveragesUseCase, ["CoveragesService"]);
container.bind("GetCoverage").toHigherOrderFunction(getCoverageUseCase, ["CoveragesService"]);
container.bind("CreateCoverage").toHigherOrderFunction(createCoverageUseCase, ["CoveragesService"]);
container.bind("UpdateCoverage").toHigherOrderFunction(updateCoverageUseCase, ["CoveragesService"]);
container.bind("DeleteCoverage").toHigherOrderFunction(deleteCoverageUseCase, ["CoveragesService"]);
container.bind("ListDocumentReferences").toHigherOrderFunction(listDocumentReferencesUseCase, ["DocumentReferencesService"]);
container.bind("GetDocumentReference").toHigherOrderFunction(getDocumentReferenceUseCase, ["DocumentReferencesService"]);
container.bind("CreateDocumentReference").toHigherOrderFunction(createDocumentReferenceUseCase, ["DocumentReferencesService"]);
container.bind("UpdateDocumentReference").toHigherOrderFunction(updateDocumentReferenceUseCase, ["DocumentReferencesService"]);
container.bind("DeleteDocumentReference").toHigherOrderFunction(deleteDocumentReferenceUseCase, ["DocumentReferencesService"]);

/**
 * Resolve a dependency of this module: `patients("ListPatients")`. The signature is the typed
 * part (key in, matching type out); the cast is only because the library's own generic `get` cannot be
 * forwarded through a generic wrapper.
 */
export const patients = <K extends keyof PatientsRegistry>(key: K): PatientsRegistry[K] =>
  (container as unknown as { get<T>(key: string): T }).get<PatientsRegistry[K]>(key);

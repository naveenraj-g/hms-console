import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type {
  ListPatients,
  GetPatient,
  CreatePatient,
  UpdatePatient,
  DeletePatient,
  SearchPatientOptions,
} from "../application/patients";
import type { PatientsService } from "../domain/patients.service";
import type {
  ListCoverages,
  GetCoverage,
  CreateCoverage,
  UpdateCoverage,
  DeleteCoverage,
} from "../application/coverages";
import type { CoveragesService } from "../domain/coverages.service";
import type {
  ListDocumentReferences,
  GetDocumentReference,
  CreateDocumentReference,
  UpdateDocumentReference,
  DeleteDocumentReference,
} from "../application/document-references";
import type { DocumentReferencesService } from "../domain/document-references.service";

/**
 * Everything this module can resolve, by name. Typed: a wrong name or a wrong dependency is a compile
 * error. Nothing here is per request: services and use cases are stateless, and the actor (token, request
 * id) is passed to each call.
 */
export interface PatientsRegistry {
  GraphQLClient: GraphQLClient;
  // Patients
  PatientsService: PatientsService;
  ListPatients: ListPatients;
  GetPatient: GetPatient;
  CreatePatient: CreatePatient;
  UpdatePatient: UpdatePatient;
  DeletePatient: DeletePatient;
  SearchPatientOptions: SearchPatientOptions;
  // Coverages
  CoveragesService: CoveragesService;
  ListCoverages: ListCoverages;
  GetCoverage: GetCoverage;
  CreateCoverage: CreateCoverage;
  UpdateCoverage: UpdateCoverage;
  DeleteCoverage: DeleteCoverage;
  // DocumentReferences
  DocumentReferencesService: DocumentReferencesService;
  ListDocumentReferences: ListDocumentReferences;
  GetDocumentReference: GetDocumentReference;
  CreateDocumentReference: CreateDocumentReference;
  UpdateDocumentReference: UpdateDocumentReference;
  DeleteDocumentReference: DeleteDocumentReference;
}

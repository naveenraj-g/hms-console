import type { CreateMedicalRecordUploadToken, GetMedicalRecordFileUrl, UploadMedicalRecords } from "../application/medical-records";
import type { MedicalRecordFilesService } from "../domain/medical-record-files.service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type {
  ListPatients,
  GetPatient,
  CreatePatient,
  CreatePatientFromJson,
  UpdatePatient,
  DeletePatient,
  SearchPatientOptions,
  ViewPatient,
  ListMyPatients,
  CreateMyPatient,
  GetPatientAccount,
  GetPatientUserLink,
  LinkPatientUser,
  UnlinkPatientUser,
} from "../application/patients";
import type { MembersService } from "@/modules/shared/server/members";
import type { PatientsService } from "../domain/patients.service";
import type {
  ListCoverages,
  GetCoverage,
  CreateCoverage,
  CreateCoverageFromJson,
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
  ViewDocumentReference,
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
  CreatePatientFromJson: CreatePatientFromJson;
  UpdatePatient: UpdatePatient;
  DeletePatient: DeletePatient;
  ViewPatient: ViewPatient;
  SearchPatientOptions: SearchPatientOptions;
  ListMyPatients: ListMyPatients;
  CreateMyPatient: CreateMyPatient;
  GetPatientUserLink: GetPatientUserLink;
  GetPatientAccount: GetPatientAccount;
  MembersService: MembersService;
  LinkPatientUser: LinkPatientUser;
  UnlinkPatientUser: UnlinkPatientUser;
  // Coverages
  CoveragesService: CoveragesService;
  ListCoverages: ListCoverages;
  GetCoverage: GetCoverage;
  CreateCoverage: CreateCoverage;
  CreateCoverageFromJson: CreateCoverageFromJson;
  UpdateCoverage: UpdateCoverage;
  DeleteCoverage: DeleteCoverage;
  // DocumentReferences
  DocumentReferencesService: DocumentReferencesService;
  ListDocumentReferences: ListDocumentReferences;
  GetDocumentReference: GetDocumentReference;
  CreateDocumentReference: CreateDocumentReference;
  UpdateDocumentReference: UpdateDocumentReference;
  DeleteDocumentReference: DeleteDocumentReference;
  ViewDocumentReference: ViewDocumentReference;
  // Medical records
  MedicalRecordFiles: MedicalRecordFilesService;
  CreateMedicalRecordUploadToken: CreateMedicalRecordUploadToken;
  UploadMedicalRecords: UploadMedicalRecords;
  GetMedicalRecordFileUrl: GetMedicalRecordFileUrl;
}

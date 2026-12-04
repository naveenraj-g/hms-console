import type { TypedContainer } from "@evyweb/ioctopus";
import { createMedicalRecordUploadTokenUseCase, getMedicalRecordFileUrlUseCase, uploadMedicalRecordsUseCase } from "../../../application/medical-records";
import { FileNestMedicalRecordFilesService } from "../../../infrastructure/medical-records";
import type { PatientsRegistry } from "../../types";

/** Medical records: the file storage (FileNest), then the use cases that need it together with patients and document references. */
export function registerMedicalRecordsModule(container: TypedContainer<PatientsRegistry>) {
  container.bind("MedicalRecordFiles").toClass(FileNestMedicalRecordFilesService);
  container.bind("CreateMedicalRecordUploadToken").toHigherOrderFunction(createMedicalRecordUploadTokenUseCase, ["PatientsService", "MedicalRecordFiles"]);
  container.bind("UploadMedicalRecords").toHigherOrderFunction(uploadMedicalRecordsUseCase, ["PatientsService", "DocumentReferencesService", "MedicalRecordFiles"]);
  container.bind("GetMedicalRecordFileUrl").toHigherOrderFunction(getMedicalRecordFileUrlUseCase, ["DocumentReferencesService", "MedicalRecordFiles"]);
}

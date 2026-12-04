import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { MedicalRecordFilesService, MedicalRecordUploadToken } from "../../domain/medical-record-files.service";
import type { PatientsService } from "../../domain/patients.service";

/**
 * A token to upload medical-record files for one patient. The patient is read first: the gateway only returns
 * patients this user may read in their own organisation, so a token cannot be had for anyone else's patient.
 */
export const createMedicalRecordUploadTokenUseCase =
  (patients: PatientsService, files: MedicalRecordFilesService) =>
  async (actor: Actor, input: { patientId: string; orgId: string | null }): Promise<MedicalRecordUploadToken> => {
    await patients.get(actor, input.patientId);
    return files.createUploadToken({ patientId: input.patientId, userId: actor.userId, orgId: input.orgId });
  };

export type CreateMedicalRecordUploadToken = ReturnType<typeof createMedicalRecordUploadTokenUseCase>;

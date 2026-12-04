import type { Actor } from "@/modules/shared/entities/auth/actor";
import { emptyDocumentReferenceForm } from "../../../entities/document-reference";
import type { MedicalRecordResult, TUploadMedicalRecords } from "../../../entities/medical-record";
import { patientDisplayName } from "../../../entities/patient";
import { toActionError } from "@/modules/shared/server/errors";
import type { DocumentReferencesService } from "../../domain/document-references.service";
import type { MedicalRecordFilesService } from "../../domain/medical-record-files.service";
import type { PatientsService } from "../../domain/patients.service";
import { FHIR_SERVER_LIMITS } from "./fhir-server-limits";

/**
 * Saves files the browser has uploaded to file storage as medical records: one DocumentReference per file.
 * Before anything is written, every file is checked in file storage (it exists, is usable, and is in this
 * patient's folder) and its name, type and size are taken from there, so a record can never point at another
 * patient's file or carry made-up details. Each file is saved on its own: one refusal does not stop the others,
 * and the caller gets one result per file to show which are saved and which can be tried again.
 */
export const uploadMedicalRecordsUseCase =
  (patients: PatientsService, documents: DocumentReferencesService, files: MedicalRecordFilesService) =>
  async (actor: Actor, input: TUploadMedicalRecords, orgId: string | null): Promise<MedicalRecordResult[]> => {
    const patient = await patients.get(actor, input.patientId);
    const stored = await files.verifyFiles(input.patientId, input.fileIds, orgId);
    const savedAt = new Date().toISOString();

    return Promise.all(
      stored.map(async (file): Promise<MedicalRecordResult> => {
        const form = emptyDocumentReferenceForm();
        form.status = "current";
        // A coded type is only sent when the FHIR server can validate it; otherwise the chosen kind is kept as text.
        form.type = FHIR_SERVER_LIMITS.typeCoding ? input.type : { coding: [], text: input.type.text || input.type.coding[0]?.display || "" };
        form.subject = { reference: `Patient/${patient.id}`, display: patientDisplayName(patient) };
        form.date = savedAt;
        form.description = input.description;
        // The file's id is what the record keeps; the file is opened through a signed link, never by an address stored here.
        form.content = [
          {
            attachment: {
              contentType: FHIR_SERVER_LIMITS.attachmentContentType ? file.contentType : "",
              language: "",
              url: file.id,
              title: file.filename,
              creation: input.recordDate || savedAt,
              size: String(file.sizeBytes),
              hash: "",
            },
            format: { system: "", code: "", display: "" },
          },
        ];
        try {
          const created = await documents.create(actor, form);
          return { fileId: file.id, filename: file.filename, documentId: created.id };
        } catch (error) {
          const failure = toActionError(error, { action: "patients.medicalRecords.upload" });
          return { fileId: file.id, filename: file.filename, error: { code: failure.code, detail: failure.detail } };
        }
      }),
    );
  };

export type UploadMedicalRecords = ReturnType<typeof uploadMedicalRecordsUseCase>;

import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { isFileId } from "../../../entities/medical-record";
import type { DocumentReferencesService } from "../../domain/document-references.service";
import type { MedicalRecordFilesService } from "../../domain/medical-record-files.service";

/**
 * A signed link to one file of a record. The record is read first, through the gateway, so only someone who may
 * read it (in their own organisation) can get a link, and the browser never names a file directly: it names a
 * record and which file of it. An attachment that is not a file id (an address from another system) is not opened.
 */
export const getMedicalRecordFileUrlUseCase =
  (documents: DocumentReferencesService, files: MedicalRecordFilesService) =>
  async (actor: Actor, input: { documentId: string; index: number; disposition: "inline" | "attachment" }) => {
    const record = await documents.get(actor, input.documentId);
    const fileId = record.content[input.index]?.attachment.url ?? "";
    if (!isFileId(fileId)) throw new NotFoundError("This record has no stored file");
    return files.getFileUrl(fileId, input.disposition);
  };

export type GetMedicalRecordFileUrl = ReturnType<typeof getMedicalRecordFileUrlUseCase>;

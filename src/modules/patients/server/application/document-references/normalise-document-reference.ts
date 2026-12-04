import { ValidationError } from "@/modules/shared/server/errors";
import type { TDocumentReferenceForm } from "../../../entities/document-reference";

/** Business rules applied on create and update: every file entry says where the file is (an address or inline content is the only way to reach it). */
export function normaliseDocumentReference(command: TDocumentReferenceForm): TDocumentReferenceForm {
  command.content.forEach((entry, index) => {
    if (!entry.attachment.url.trim()) {
      throw new ValidationError("A file address is required", { [`content.${index}.attachment.url`]: ["validation.required"] });
    }
  });
  return command;
}

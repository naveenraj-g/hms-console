"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { DocumentReferenceUpdateSchema } from "../../entities/document-reference";
import { updateDocumentReferenceController } from "../interface-adapters/document-references/document-reference.controllers";

/** Updates a documentReference. Needs `document_reference:update`. */
export const updateDocumentReferenceAction = permissionAction("document_reference:update")
  .metadata({ name: "patients.documentReference.update" })
  .inputSchema(DocumentReferenceUpdateSchema)
  .action(async ({ parsedInput }) => updateDocumentReferenceController(parsedInput));

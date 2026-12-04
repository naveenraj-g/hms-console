"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { DocumentReferenceFormSchema } from "../../entities/document-reference";
import { createDocumentReferenceController } from "../interface-adapters/document-references/document-reference.controllers";

/** Creates a documentReference. Needs `document_reference:create` (checked here, and again by the gateway from the token). */
export const createDocumentReferenceAction = permissionAction("document_reference:create")
  .metadata({ name: "patients.documentReference.create" })
  .inputSchema(DocumentReferenceFormSchema)
  .action(async ({ parsedInput }) => createDocumentReferenceController(parsedInput));

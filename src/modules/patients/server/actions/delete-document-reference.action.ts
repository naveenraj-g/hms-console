"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deleteDocumentReferenceController } from "../interface-adapters/document-references/document-reference.controllers";

/** Deletes a documentReference. Needs `document_reference:delete`. The FHIR server may refuse (e.g. others still point at it). */
export const deleteDocumentReferenceAction = permissionAction("document_reference:delete")
  .metadata({ name: "patients.documentReference.delete" })
  .inputSchema(z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) }))
  .action(async ({ parsedInput }) => deleteDocumentReferenceController(parsedInput.id));

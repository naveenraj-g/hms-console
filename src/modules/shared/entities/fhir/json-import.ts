import { z } from "zod";

/** The most text a pasted FHIR resource may have: a resource is small, so a larger paste is a mistake or an attack. */
export const FHIR_JSON_MAX_LENGTH = 200_000;

/** What the "create from FHIR JSON" screens send: the pasted text, as it is. The server parses it. */
export const FhirJsonImportSchema = z.object({
  json: z.string().trim().min(1, "validation.required").max(FHIR_JSON_MAX_LENGTH, "validation.invalidFormat"),
});
export type TFhirJsonImport = z.infer<typeof FhirJsonImportSchema>;

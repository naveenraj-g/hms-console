/**
 * Things the FHIR server in use cannot validate yet, so a medical record is saved without them. Each one is a
 * terminology gap in the FHIR server, not in this app; set the flag to `true` once the FHIR server accepts it.
 *
 *  - `attachmentContentType`: FHIR binds `attachment.contentType`, as a required binding, to the MimeType value
 *    set (system `urn:ietf:bcp:13`), which has no list of codes to check against. The server cannot resolve that
 *    system and refuses EVERY value ("The System URI could not be determined for the code 'text/plain'"). Left off the
 *    record, the type is not lost: FileNest keeps the real type and serves the file with it, and the file name (with
 *    its extension) is the record's title. (HAPI validates this system by pattern; this server should do the same.)
 *  - `typeCoding`: the document type is a LOINC code. The server has no LOINC loaded (`just terminology-loinc`) and
 *    asks the public tx.fhir.org instead, which answers with an error, so any coded type is refused. Without it the
 *    type is saved as plain text (the name of the chosen kind).
 */
export const FHIR_SERVER_LIMITS = {
  attachmentContentType: false,
  typeCoding: false,
} as const;

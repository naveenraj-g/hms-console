import type { DocumentReference, DocumentReferenceRow } from "../../../entities/document-reference";

/** A short name for messages: the title of the first file, the description, or the id. */
export const documentReferenceLabel = (document: Pick<DocumentReference, "content" | "description" | "id">) =>
  document.content.find((entry) => entry.attachment.title)?.attachment.title || document.description || document.id;

/** A DocumentReference as a table row: plain strings the UI can render directly. */
export function toDocumentReferenceRow(document: DocumentReference): DocumentReferenceRow {
  return {
    id: document.id,
    title: documentReferenceLabel(document),
    type: document.type.coding[0]?.display || document.type.coding[0]?.code || document.type.text,
    subject: document.subject.display || document.subject.reference,
    author: document.authors[0]?.display || document.authors[0]?.reference || "",
    date: document.date,
    status: document.status,
    lastUpdated: document.lastUpdated ?? "",
  };
}

"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { DocumentReference, DocumentReferenceRow } from "../../../entities/document-reference";
import type { deleteDocumentReferenceAction } from "../../../server/actions/document-references";
import { DocumentReferenceDetails } from "./document-reference-details";

export interface MedicalRecordRowPermissions {
  canDelete: boolean;
}

/** Quick view and delete of one medical record row. A record is replaced by uploading again, so there is no edit. */
export function MedicalRecordRowActions({ row, canDelete, deleteAction }: { row: DocumentReferenceRow; deleteAction: typeof deleteDocumentReferenceAction } & MedicalRecordRowPermissions) {
  const t = useTranslations("patients.medicalRecords");
  const name = row.title;

  return (
    <EntityRowActions
      id={row.id}
      name={name}
      canDelete={canDelete}
      action={deleteAction}
      quickView={{
        endpoint: `/api/patients/document-references/${row.id}`,
        reference: `DocumentReference/${row.id}`,
        render: (entity: DocumentReference) => <DocumentReferenceDetails document={entity} />,
      }}
      labels={{
        title: t("delete.title"),
        description: t("delete.description", { name }),
        confirm: t("delete.confirm"),
        deleting: t("delete.deleting"),
        cancel: t("delete.cancel"),
        done: t("delete.done"),
        doneDetail: t("delete.doneDetail", { name }),
      }}
    />
  );
}

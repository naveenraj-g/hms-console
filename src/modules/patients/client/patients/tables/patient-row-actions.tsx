"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import { patientPaths } from "../../../entities/paths";
import type { Patient, PatientRow } from "../../../entities/patient";
import type { deletePatientAction } from "../../../server/actions/patients";
import { PatientDetails } from "./patient-details";

export interface PatientRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Quick view, edit and delete of one patient row: the shared row actions with this resource's texts. */
export function PatientRowActions({ row, canUpdate, canDelete, deleteAction }: { row: PatientRow; deleteAction: typeof deletePatientAction } & PatientRowPermissions) {
  const t = useTranslations("patients.patients");
  const name = row.name;

  return (
    <EntityRowActions
      id={row.id}
      name={name}
      editHref={canUpdate ? patientPaths.edit(row.id) : undefined}
      canDelete={canDelete}
      action={deleteAction}
      quickView={{
        endpoint: `/api/patients/patients/${row.id}`,
        reference: `Patient/${row.id}`,
        render: (entity: Patient) => <PatientDetails patient={entity} />,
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

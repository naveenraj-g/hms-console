"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { Medication, MedicationRow } from "../../../entities/medication";
import type { deleteMedicationAction } from "../../../server/actions/medications";
import { MedicationDetails } from "./medication-details";

export interface MedicationRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Quick view, edit and delete of one medication row. */
export function MedicationRowActions({
  row,
  canUpdate,
  canDelete,
  deleteAction,
}: {
  row: MedicationRow;
  deleteAction: typeof deleteMedicationAction;
} & MedicationRowPermissions) {
  const t = useTranslations("administration.medications");
  const name = row.name;

  return (
    <EntityRowActions
      id={row.id}
      name={name}
      editHref={canUpdate ? `/administration/medications/${row.id}` : undefined}
      canDelete={canDelete}
      action={deleteAction}
      quickView={{
        endpoint: `/api/administration/medications/${row.id}`,
        reference: `Medication/${row.id}`,
        render: (entity: Medication) => <MedicationDetails medication={entity} />,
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

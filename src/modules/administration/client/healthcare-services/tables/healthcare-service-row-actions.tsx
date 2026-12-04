"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { HealthcareServiceRow } from "../../../entities/healthcare-service";
import type { deleteHealthcareServiceAction } from "../../../server/actions/delete-healthcare-service.action";

export interface HealthcareServiceRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Edit and delete of one service row: the shared row actions with this resource's texts. */
export function HealthcareServiceRowActions({ row, canUpdate, canDelete, deleteAction }: { row: HealthcareServiceRow; deleteAction: typeof deleteHealthcareServiceAction } & HealthcareServiceRowPermissions) {
  const t = useTranslations("administration.healthcareServices");
  const name = row.name;

  return (
    <EntityRowActions
      id={row.id}
      editHref={canUpdate ? `/administration/healthcare-services/${row.id}` : undefined}
      canDelete={canDelete}
      action={deleteAction}
      labels={{
        edit: t("actions.edit", { name }),
        delete: t("actions.delete", { name }),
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

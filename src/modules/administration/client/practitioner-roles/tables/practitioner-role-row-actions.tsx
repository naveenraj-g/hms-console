"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { PractitionerRoleRow } from "../../../entities/practitioner-role";
import type { deletePractitionerRoleAction } from "../../../server/actions/practitioner-roles";

export interface PractitionerRoleRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Edit and delete of one practitioner row: the shared row actions with this resource's texts. */
export function PractitionerRoleRowActions({ row, canUpdate, canDelete, deleteAction }: { row: PractitionerRoleRow; deleteAction: typeof deletePractitionerRoleAction } & PractitionerRoleRowPermissions) {
  const t = useTranslations("administration.practitionerRoles");
  // A role has no name of its own: it is shown by who holds it.
  const name = row.practitioner;

  return (
    <EntityRowActions
      id={row.id}
      editHref={canUpdate ? `/administration/practitioner-roles/${row.id}` : undefined}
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

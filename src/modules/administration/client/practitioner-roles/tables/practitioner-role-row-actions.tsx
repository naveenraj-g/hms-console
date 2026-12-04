"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { PractitionerRole, PractitionerRoleRow } from "../../../entities/practitioner-role";
import { PractitionerRoleDetails } from "./practitioner-role-details";
import type { deletePractitionerRoleAction } from "../../../server/actions/practitioner-roles";

export interface PractitionerRoleRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Quick view, edit and delete of one practitioner row: the shared row actions with this resource's texts. */
export function PractitionerRoleRowActions({ row, canUpdate, canDelete, deleteAction }: { row: PractitionerRoleRow; deleteAction: typeof deletePractitionerRoleAction } & PractitionerRoleRowPermissions) {
  const t = useTranslations("administration.practitionerRoles");
  // A role has no name of its own: it is shown by who holds it.
  const name = row.practitioner;

  return (
    <EntityRowActions
      id={row.id}
      name={name}
      editHref={canUpdate ? `/administration/practitioner-roles/${row.id}` : undefined}
      canDelete={canDelete}
      action={deleteAction}
      quickView={{
        endpoint: `/api/administration/practitioner-roles/${row.id}`,
        reference: `PractitionerRole/${row.id}`,
        render: (entity: PractitionerRole) => <PractitionerRoleDetails role={entity} />,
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

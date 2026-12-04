"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { OrganizationRow } from "../../../entities/organization";
import type { deleteOrganizationAction } from "../../../server/actions/delete-organization.action";

export interface OrganizationRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Edit and delete of one organization row: the shared row actions with this resource's texts. */
export function OrganizationRowActions({
  row,
  canUpdate,
  canDelete,
  deleteAction,
}: { row: OrganizationRow; deleteAction: typeof deleteOrganizationAction } & OrganizationRowPermissions) {
  const t = useTranslations("administration.organizations");
  const name = row.name;

  return (
    <EntityRowActions
      id={row.id}
      editHref={canUpdate ? `/administration/organizations/${row.id}` : undefined}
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

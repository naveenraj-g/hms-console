"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { Organization, OrganizationRow } from "../../../entities/organization";
import { OrganizationDetails } from "./organization-details";
import type { deleteOrganizationAction } from "../../../server/actions/organizations";

export interface OrganizationRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Quick view, edit and delete of one organization row: the shared row actions with this resource's texts. */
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
      name={name}
      editHref={canUpdate ? `/administration/organizations/${row.id}` : undefined}
      canDelete={canDelete}
      action={deleteAction}
      quickView={{
        endpoint: `/api/administration/organizations/${row.id}`,
        reference: `Organization/${row.id}`,
        render: (entity: Organization) => <OrganizationDetails organization={entity} />,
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

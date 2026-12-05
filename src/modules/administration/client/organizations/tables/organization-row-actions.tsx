"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { Organization, OrganizationRow } from "../../../entities/organization";
import { OrganizationDetails } from "./organization-details";
import type { deleteOrganizationAction } from "../../../server/actions/organizations";

type Kind = "child" | "service" | "location" | "role";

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
  extraItems,
  onDeleted,
  returnView,
}: { row: Pick<OrganizationRow, "id" | "name">; deleteAction: typeof deleteOrganizationAction; extraItems?: ReactNode; onDeleted?: () => void; returnView?: "tree" } & OrganizationRowPermissions) {
  const t = useTranslations("administration.organizations");
  const d = useTranslations(`administration.organizations.dependencies`);
  const name = row.name;

  return (
    <EntityRowActions
      id={row.id}
      name={name}
      // After editing, the user goes back to the view they came from (the hierarchy is not the default view).
      editHref={canUpdate ? `/administration/organizations/${row.id}${returnView ? `?view=${returnView}` : ""}` : undefined}
      canDelete={canDelete}
      action={deleteAction}
      dependencies={{
        endpoint: `/api/administration/organizations/${row.id}/dependencies`,
        title: d("titleDelete", { name }),
        description: d("descriptionDelete"),
        kindLabel: (kind, total) => d(`kinds.${kind as Kind}`, { count: total }),
      }}
      extraItems={extraItems}
      onDeleted={onDeleted}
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

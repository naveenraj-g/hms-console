"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { LocationRow } from "../../../entities/location";
import type { deleteLocationAction } from "../../../server/actions/delete-location.action";

export interface LocationRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Edit and delete of one location row: the shared row actions with this resource's texts. */
export function LocationRowActions({ row, canUpdate, canDelete, deleteAction }: { row: LocationRow; deleteAction: typeof deleteLocationAction } & LocationRowPermissions) {
  const t = useTranslations("administration.locations");
  const name = row.name;

  return (
    <EntityRowActions
      id={row.id}
      editHref={canUpdate ? `/administration/locations/${row.id}` : undefined}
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

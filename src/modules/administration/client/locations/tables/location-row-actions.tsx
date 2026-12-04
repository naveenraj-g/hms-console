"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { Location, LocationRow } from "../../../entities/location";
import { LocationDetails } from "./location-details";
import type { deleteLocationAction } from "../../../server/actions/locations";

export interface LocationRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Quick view, edit and delete of one location row: the shared row actions with this resource's texts. */
export function LocationRowActions({ row, canUpdate, canDelete, deleteAction }: { row: LocationRow; deleteAction: typeof deleteLocationAction } & LocationRowPermissions) {
  const t = useTranslations("administration.locations");
  const name = row.name;

  return (
    <EntityRowActions
      id={row.id}
      name={name}
      editHref={canUpdate ? `/administration/locations/${row.id}` : undefined}
      canDelete={canDelete}
      action={deleteAction}
      quickView={{
        endpoint: `/api/administration/locations/${row.id}`,
        reference: `Location/${row.id}`,
        render: (entity: Location) => <LocationDetails location={entity} />,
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

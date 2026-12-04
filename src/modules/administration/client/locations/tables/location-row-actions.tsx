"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { Location, LocationRow } from "../../../entities/location";
import { LocationDetails } from "./location-details";
import type { deleteLocationAction } from "../../../server/actions/locations";

type Kind = "occupiedBed" | "child" | "service" | "schedule";

export interface LocationRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Quick view, edit and delete of one location row: the shared row actions with this resource's texts. */
export function LocationRowActions({
  row,
  canUpdate,
  canDelete,
  deleteAction,
  extraItems,
  onDeleted,
}: { row: Pick<LocationRow, "id" | "name">; deleteAction: typeof deleteLocationAction; extraItems?: ReactNode; onDeleted?: () => void } & LocationRowPermissions) {
  const t = useTranslations("administration.locations");
  const d = useTranslations(`administration.locations.dependencies`);
  const name = row.name;

  return (
    <EntityRowActions
      id={row.id}
      name={name}
      editHref={canUpdate ? `/administration/locations/${row.id}` : undefined}
      canDelete={canDelete}
      action={deleteAction}
      dependencies={{
        endpoint: `/api/administration/locations/${row.id}/dependencies`,
        title: d("titleDelete", { name }),
        description: d("descriptionDelete"),
        kindLabel: (kind, total) => d(`kinds.${kind as Kind}`, { count: total }),
      }}
      extraItems={extraItems}
      onDeleted={onDeleted}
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

"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { DeviceDefinition, DeviceDefinitionRow } from "../../../entities/device-definition";
import type { deleteDeviceDefinitionAction } from "../../../server/actions/device-definitions";
import { DeviceDefinitionDetails } from "./device-definition-details";

export interface DeviceDefinitionRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Quick view, edit and delete of one device definition row. */
export function DeviceDefinitionRowActions({
  row,
  canUpdate,
  canDelete,
  deleteAction,
}: {
  row: DeviceDefinitionRow;
  deleteAction: typeof deleteDeviceDefinitionAction;
} & DeviceDefinitionRowPermissions) {
  const t = useTranslations("administration.deviceDefinitions");
  const name = row.name;

  return (
    <EntityRowActions
      id={row.id}
      name={name}
      editHref={canUpdate ? `/administration/device-definitions/${row.id}` : undefined}
      canDelete={canDelete}
      action={deleteAction}
      quickView={{
        endpoint: `/api/administration/device-definitions/${row.id}`,
        reference: `DeviceDefinition/${row.id}`,
        render: (entity: DeviceDefinition) => <DeviceDefinitionDetails definition={entity} />,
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

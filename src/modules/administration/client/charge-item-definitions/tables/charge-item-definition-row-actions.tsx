"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { ChargeItemDefinition, ChargeItemDefinitionRow } from "../../../entities/charge-item-definition";
import type { deleteChargeItemDefinitionAction } from "../../../server/actions/charge-item-definitions";
import { ChargeItemDefinitionDetails } from "./charge-item-definition-details";

export interface ChargeItemDefinitionRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Quick view, edit and delete of one charge item definition row. */
export function ChargeItemDefinitionRowActions({
  row,
  canUpdate,
  canDelete,
  deleteAction,
}: {
  row: ChargeItemDefinitionRow;
  deleteAction: typeof deleteChargeItemDefinitionAction;
} & ChargeItemDefinitionRowPermissions) {
  const t = useTranslations("administration.chargeItemDefinitions");
  const d = useTranslations("administration.chargeItemDefinitions.dependencies");
  const name = row.title;

  return (
    <EntityRowActions
      id={row.id}
      name={name}
      editHref={canUpdate ? `/administration/charge-item-definitions/${row.id}` : undefined}
      canDelete={canDelete}
      action={deleteAction}
      dependencies={{
        endpoint: `/api/administration/charge-item-definitions/${row.id}/dependencies`,
        title: d("titleDelete", { name }),
        description: d("descriptionDelete"),
        kindLabel: (kind, total) => d(`kinds.${kind as "active"}`, { count: total }),
      }}
      quickView={{
        endpoint: `/api/administration/charge-item-definitions/${row.id}`,
        reference: `ChargeItemDefinition/${row.id}`,
        render: (entity: ChargeItemDefinition) => <ChargeItemDefinitionDetails definition={entity} />,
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


"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { SpecimenDefinition, SpecimenDefinitionRow } from "../../../entities/specimen-definition";
import type { deleteSpecimenDefinitionAction } from "../../../server/actions/specimen-definitions";
import { SpecimenDefinitionDetails } from "./specimen-definition-details";

export interface SpecimenDefinitionRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Quick view, edit and delete of one specimen definition row (with dependency check before delete). */
export function SpecimenDefinitionRowActions({
  row,
  canUpdate,
  canDelete,
  deleteAction,
}: {
  row: SpecimenDefinitionRow;
  deleteAction: typeof deleteSpecimenDefinitionAction;
} & SpecimenDefinitionRowPermissions) {
  const t = useTranslations("administration.specimenDefinitions");
  const d = useTranslations("administration.specimenDefinitions.dependencies");
  const name = row.name;

  return (
    <EntityRowActions
      id={row.id}
      name={name}
      editHref={canUpdate ? `/administration/specimen-definitions/${row.id}` : undefined}
      canDelete={canDelete}
      action={deleteAction}
      dependencies={{
        endpoint: `/api/administration/specimen-definitions/${row.id}/dependencies`,
        title: d("titleDelete", { name }),
        description: d("descriptionDelete"),
        kindLabel: (kind, total) => d(`kinds.${kind as "activityDefinition"}`, { count: total }),
      }}
      quickView={{
        endpoint: `/api/administration/specimen-definitions/${row.id}`,
        reference: `SpecimenDefinition/${row.id}`,
        render: (entity: SpecimenDefinition) => <SpecimenDefinitionDetails definition={entity} />,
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


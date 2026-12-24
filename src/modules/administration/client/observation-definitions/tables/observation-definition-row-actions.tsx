"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { ObservationDefinition, ObservationDefinitionRow } from "../../../entities/observation-definition";
import type { deleteObservationDefinitionAction } from "../../../server/actions/observation-definitions";
import { ObservationDefinitionDetails } from "./observation-definition-details";

export interface ObservationDefinitionRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Quick view, edit and delete of one observation definition row. */
export function ObservationDefinitionRowActions({
  row,
  canUpdate,
  canDelete,
  deleteAction,
}: {
  row: ObservationDefinitionRow;
  deleteAction: typeof deleteObservationDefinitionAction;
} & ObservationDefinitionRowPermissions) {
  const t = useTranslations("administration.observationDefinitions");
  const d = useTranslations("administration.observationDefinitions.dependencies");
  const name = row.name;

  return (
    <EntityRowActions
      id={row.id}
      name={name}
      editHref={canUpdate ? `/administration/observation-definitions/${row.id}` : undefined}
      canDelete={canDelete}
      action={deleteAction}
      dependencies={{
        endpoint: `/api/administration/observation-definitions/${row.id}/dependencies`,
        title: d("titleDelete", { name }),
        description: d("descriptionDelete"),
        kindLabel: (kind, total) => d(`kinds.${kind as "activityDefinition"}`, { count: total }),
      }}
      quickView={{
        endpoint: `/api/administration/observation-definitions/${row.id}`,
        reference: `ObservationDefinition/${row.id}`,
        render: (entity: ObservationDefinition) => <ObservationDefinitionDetails definition={entity} />,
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

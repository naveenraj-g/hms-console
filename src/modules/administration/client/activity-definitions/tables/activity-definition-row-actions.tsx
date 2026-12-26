"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { ActivityDefinition, ActivityDefinitionRow } from "../../../entities/activity-definition";
import type { deleteActivityDefinitionAction } from "../../../server/actions/activity-definitions";
import { ActivityDefinitionDetails } from "./activity-definition-details";

export interface ActivityDefinitionRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Quick view, edit and delete of one activity definition row. */
export function ActivityDefinitionRowActions({
  row,
  canUpdate,
  canDelete,
  deleteAction,
}: {
  row: ActivityDefinitionRow;
  deleteAction: typeof deleteActivityDefinitionAction;
} & ActivityDefinitionRowPermissions) {
  const t = useTranslations("administration.activityDefinitions");
  const d = useTranslations("administration.activityDefinitions.dependencies");
  const name = row.title;

  return (
    <EntityRowActions
      id={row.id}
      name={name}
      editHref={canUpdate ? `/administration/activity-definitions/${row.id}` : undefined}
      canDelete={canDelete}
      action={deleteAction}
      dependencies={{
        endpoint: `/api/administration/activity-definitions/${row.id}/dependencies`,
        title: d("titleDelete", { name }),
        description: d("descriptionDelete"),
        kindLabel: (kind, total) => d(`kinds.${kind as "price"}`, { count: total }),
      }}
      quickView={{
        endpoint: `/api/administration/activity-definitions/${row.id}`,
        reference: `ActivityDefinition/${row.id}`,
        render: (entity: ActivityDefinition) => <ActivityDefinitionDetails definition={entity} />,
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

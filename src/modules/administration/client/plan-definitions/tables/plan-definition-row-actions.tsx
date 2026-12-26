"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { PlanDefinition, PlanDefinitionRow } from "../../../entities/plan-definition";
import type { deletePlanDefinitionAction } from "../../../server/actions/plan-definitions";
import { PlanDefinitionDetails } from "./plan-definition-details";

export interface PlanDefinitionRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Quick view, edit and delete of one plan definition row. */
export function PlanDefinitionRowActions({
  row,
  canUpdate,
  canDelete,
  deleteAction,
}: {
  row: PlanDefinitionRow;
  deleteAction: typeof deletePlanDefinitionAction;
} & PlanDefinitionRowPermissions) {
  const t = useTranslations("administration.planDefinitions");
  const name = row.title;

  return (
    <EntityRowActions
      id={row.id}
      name={name}
      editHref={canUpdate ? `/administration/plan-definitions/${row.id}` : undefined}
      canDelete={canDelete}
      action={deleteAction}
      quickView={{
        endpoint: `/api/administration/plan-definitions/${row.id}`,
        reference: `PlanDefinition/${row.id}`,
        render: (entity: PlanDefinition) => <PlanDefinitionDetails definition={entity} />,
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

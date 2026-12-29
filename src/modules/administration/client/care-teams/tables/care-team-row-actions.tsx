"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { CareTeam, CareTeamRow } from "../../../entities/care-team";
import type { deleteCareTeamAction } from "../../../server/actions/care-teams";
import { CareTeamDetails } from "./care-team-details";

export interface CareTeamRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Quick view, edit and delete of one care team row. */
export function CareTeamRowActions({
  row,
  canUpdate,
  canDelete,
  deleteAction,
}: {
  row: CareTeamRow;
  deleteAction: typeof deleteCareTeamAction;
} & CareTeamRowPermissions) {
  const t = useTranslations("administration.careTeams");
  const name = row.name;

  return (
    <EntityRowActions
      id={row.id}
      name={name}
      editHref={canUpdate ? `/administration/care-teams/${row.id}` : undefined}
      canDelete={canDelete}
      action={deleteAction}
      quickView={{
        endpoint: `/api/administration/care-teams/${row.id}`,
        reference: `CareTeam/${row.id}`,
        render: (entity: CareTeam) => <CareTeamDetails careTeam={entity} />,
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

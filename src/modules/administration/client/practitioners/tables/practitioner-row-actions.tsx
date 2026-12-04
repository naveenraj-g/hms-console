"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { Practitioner, PractitionerRow } from "../../../entities/practitioner";
import { PractitionerDetails } from "./practitioner-details";
import type { deletePractitionerAction } from "../../../server/actions/practitioners";

export interface PractitionerRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Quick view, edit and delete of one practitioner row: the shared row actions with this resource's texts. */
export function PractitionerRowActions({ row, canUpdate, canDelete, deleteAction }: { row: PractitionerRow; deleteAction: typeof deletePractitionerAction } & PractitionerRowPermissions) {
  const t = useTranslations("administration.practitioners");
  const name = row.name;

  return (
    <EntityRowActions
      id={row.id}
      name={name}
      editHref={canUpdate ? `/administration/practitioners/${row.id}` : undefined}
      canDelete={canDelete}
      action={deleteAction}
      quickView={{
        endpoint: `/api/administration/practitioners/${row.id}`,
        reference: `Practitioner/${row.id}`,
        render: (entity: Practitioner) => <PractitionerDetails practitioner={entity} />,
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

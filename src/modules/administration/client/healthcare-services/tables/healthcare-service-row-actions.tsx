"use client";

import { useTranslations } from "next-intl";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { HealthcareService, HealthcareServiceRow } from "../../../entities/healthcare-service";
import { HealthcareServiceDetails } from "./healthcare-service-details";
import type { deleteHealthcareServiceAction } from "../../../server/actions/healthcare-services";

export interface HealthcareServiceRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Quick view, edit and delete of one service row: the shared row actions with this resource's texts. */
export function HealthcareServiceRowActions({ row, canUpdate, canDelete, deleteAction }: { row: HealthcareServiceRow; deleteAction: typeof deleteHealthcareServiceAction } & HealthcareServiceRowPermissions) {
  const t = useTranslations("administration.healthcareServices");
  const name = row.name;

  return (
    <EntityRowActions
      id={row.id}
      name={name}
      editHref={canUpdate ? `/administration/healthcare-services/${row.id}` : undefined}
      canDelete={canDelete}
      action={deleteAction}
      quickView={{
        endpoint: `/api/administration/healthcare-services/${row.id}`,
        reference: `HealthcareService/${row.id}`,
        render: (entity: HealthcareService) => <HealthcareServiceDetails service={entity} />,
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

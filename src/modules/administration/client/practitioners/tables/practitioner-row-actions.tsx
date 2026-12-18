"use client";

import { useState } from "react";
import { UserRoundCheckIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { EntityRowActions } from "@/modules/shared/client/forms";
import type { Practitioner, PractitionerRow } from "../../../entities/practitioner";
import { LinkUserDialog, type AccountActions } from "@/modules/shared/client/accounts";
import { PractitionerDetails } from "./practitioner-details";
import type { deletePractitionerAction } from "../../../server/actions/practitioners";

export interface PractitionerRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
  /** Set only for people who may link accounts (`practitioner:link`). */
  account?: AccountActions;
}

/** Quick view, edit and delete of one practitioner row: the shared row actions with this resource's texts. */
export function PractitionerRowActions({ row, canUpdate, canDelete, account, deleteAction }: { row: PractitionerRow; deleteAction: typeof deletePractitionerAction } & PractitionerRowPermissions) {
  const t = useTranslations("administration.practitioners");
  const name = row.name;

  const [linking, setLinking] = useState(false);

  return (
    <>
    <EntityRowActions
      extraItems={
        account ? (
          <DropdownMenuItem onClick={() => setLinking(true)}>
            <UserRoundCheckIcon /> {t("account.menu")}
          </DropdownMenuItem>
        ) : undefined
      }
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
    {/* Outside the menu, which unmounts its items when it closes. */}
    {account ? (
      <LinkUserDialog
        id={row.id}
        name={name}
        endpoint={`/api/administration/practitioners/${row.id}/user`}
        texts={{ title: t("account.title", { name }), description: t("account.description"), choose: t("account.choose"), empty: t("account.empty") }}
        // The Practitioner app opens with an IAM role, which linking does not give.
        warn={(member) => (member.roles.some((role) => role.startsWith("practitioner")) ? null : t("account.needsRole"))}
        open={linking}
        onOpenChange={setLinking}
        actions={account}
      />
    ) : null}
    </>
  );
}

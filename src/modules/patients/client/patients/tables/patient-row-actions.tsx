"use client";

import { useState } from "react";
import { CalendarPlusIcon, UserRoundCheckIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { LinkUserDialog, type AccountActions } from "@/modules/shared/client/accounts";
import { EntityRowActions } from "@/modules/shared/client/forms";
import { patientPaths, patientPathsIn, type PatientArea } from "../../../entities/paths";
import type { Patient, PatientRow } from "../../../entities/patient";
import type { deletePatientAction } from "../../../server/actions/patients";
import { PatientBasics, PatientDetails } from "./patient-details";

export interface PatientRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
  /** The user may open the appointments area (its menu permission). */
  canBook: boolean;
}

/** Quick view, edit and delete of one patient row: the shared row actions with this resource's texts. */
export function PatientRowActions({ row, canUpdate, canDelete, canBook, area, account, deleteAction }: { row: PatientRow; area: PatientArea; account?: AccountActions; deleteAction: typeof deletePatientAction } & PatientRowPermissions) {
  const t = useTranslations("patients.patients");
  const name = row.name;
  const [linking, setLinking] = useState(false);

  const menu = (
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
      editHref={canUpdate ? patientPathsIn[area].edit(row.id) : undefined}
      canDelete={canDelete}
      action={deleteAction}
      quickView={{
        endpoint: `/api/patients/patients/${row.id}`,
        reference: `Patient/${row.id}`,
        // The front desk registers a few fields; administration works with the whole record.
        render: (entity: Patient) => (area === "administration" ? <PatientDetails patient={entity} /> : <PatientBasics patient={entity} />),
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
        endpoint={`/api/patients/patients/${row.id}/user`}
        texts={{ title: t("account.title", { name }), description: t("account.description"), choose: t("account.choose"), empty: t("account.empty") }}
        open={linking}
        onOpenChange={setLinking}
        actions={account}
      />
    ) : null}
    </>
  );

  if (!canBook) return menu;
  // Booking is the common next step, so it sits beside the menu rather than inside it.
  return (
    <div className="flex items-center justify-end gap-1">
      <Link
        href={patientPaths.bookAppointment(row.id)}
        aria-label={t("lookup.appointments.addLabel", { name })}
        title={t("lookup.appointments.add")}
        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "whitespace-nowrap")}
      >
        <CalendarPlusIcon className="size-4" aria-hidden="true" />
        <span className="max-lg:sr-only">{t("lookup.appointments.add")}</span>
      </Link>
      {menu}
    </div>
  );
}

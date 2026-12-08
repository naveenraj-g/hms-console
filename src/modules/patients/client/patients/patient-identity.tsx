"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { GENDERS } from "../../entities/patient";

export interface PatientIdentityProps {
  name: string;
  identifier: string;
  gender: string;
  birthDate: string;
  phone: string;
  active: boolean;
  deceased: boolean;
}

/**
 * Who the patient is: the same on every page about one patient, so nothing is added to the wrong person.
 * `compact` puts it all on one line (wrapping on a narrow screen) for screens that need the height.
 */
export function PatientIdentity({ name, identifier, gender, birthDate, phone, active, deceased, compact }: PatientIdentityProps & { compact?: boolean }) {
  const t = useTranslations("patients.patients");
  const facts = [
    identifier,
    (GENDERS as readonly string[]).includes(gender) ? t(`gender.${gender as (typeof GENDERS)[number]}`) : "",
    birthDate ? t("workspace.born", { date: birthDate }) : "",
    phone,
  ].filter(Boolean);

  const heading = (
    <>
      <h1 className={compact ? "text-lg font-semibold" : "text-2xl font-semibold"}>{name}</h1>
      <Badge variant={active ? "default" : "secondary"}>{active ? t("status.active") : t("status.inactive")}</Badge>
      {deceased ? <Badge variant="outline">{t("status.deceased")}</Badge> : null}
    </>
  );
  const details = facts.length > 0 ? <p className="text-sm text-muted-foreground">{facts.join(" · ")}</p> : null;

  return compact ? (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
      {heading}
      {details}
    </div>
  ) : (
    <>
      <div className="flex flex-wrap items-center gap-3">{heading}</div>
      {details}
    </>
  );
}

"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { GENDERS } from "../../entities/patient";

export interface PatientIdentityProps {
  name: string;
  identifier: string;
  gender: string;
  birthDate: string;
  /** Age in years, worked out on the server ("" when the birth date is not known). */
  age: string;
  phone: string;
  active: boolean;
  deceased: boolean;
}

/**
 * Who the patient is: the same on every page about one patient, so nothing is added to the wrong person.
 * `compact` puts it all on one line (wrapping on a narrow screen) for screens that need the height.
 */
export function PatientIdentity({ name, identifier, gender, birthDate, age, phone, active, deceased, compact }: PatientIdentityProps & { compact?: boolean }) {
  const t = useTranslations("patients.patients");
  const facts = [
    identifier,
    (GENDERS as readonly string[]).includes(gender) ? t(`gender.${gender as (typeof GENDERS)[number]}`) : "",
    age ? t("workspace.age", { age: Number(age) }) : "",
    // A year alone is what an age was turned into: only a real date is worth showing as a birth date.
    birthDate.length > 4 ? t("workspace.born", { date: birthDate }) : "",
    phone,
  ].filter(Boolean);

  const heading = (
    <>
      <h1 className={compact ? "text-lg font-semibold" : "text-2xl font-semibold"}>{name}</h1>
      <Badge variant={statusTone(active ? "active" : "inactive")}>{active ? t("status.active") : t("status.inactive")}</Badge>
      {deceased ? <Badge variant="danger">{t("status.deceased")}</Badge> : null}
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

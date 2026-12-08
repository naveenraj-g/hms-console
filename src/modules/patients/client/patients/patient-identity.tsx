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

/** Who the patient is: the same on every page about one patient, so records are not added to the wrong person. */
export function PatientIdentity({ name, identifier, gender, birthDate, phone, active, deceased }: PatientIdentityProps) {
  const t = useTranslations("patients.patients");
  const facts = [
    identifier,
    (GENDERS as readonly string[]).includes(gender) ? t(`gender.${gender as (typeof GENDERS)[number]}`) : "",
    birthDate ? t("workspace.born", { date: birthDate }) : "",
    phone,
  ].filter(Boolean);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{name}</h1>
        <Badge variant={active ? "default" : "secondary"}>{active ? t("status.active") : t("status.inactive")}</Badge>
        {deceased ? <Badge variant="outline">{t("status.deceased")}</Badge> : null}
      </div>
      {facts.length > 0 ? <p className="text-sm text-muted-foreground">{facts.join(" · ")}</p> : null}
    </>
  );
}

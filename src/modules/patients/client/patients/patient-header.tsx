"use client";

import { useTranslations } from "next-intl";
import { ArrowLeftIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { patientPaths } from "../../entities/paths";
import { GENDERS } from "../../entities/patient";

/** Who the patient is, and the tabs of the patient's pages (the current one is marked). */
export function PatientHeader({
  id,
  name,
  identifier,
  gender,
  birthDate,
  phone,
  active,
  deceased,
  canViewRecords,
  canEdit,
}: {
  id: string;
  name: string;
  identifier: string;
  gender: string;
  birthDate: string;
  phone: string;
  active: boolean;
  deceased: boolean;
  canViewRecords: boolean;
  canEdit: boolean;
}) {
  const t = useTranslations("patients.patients.workspace");
  const tg = useTranslations("patients.patients.gender");
  const tc = useTranslations("patients.patients");
  const pathname = usePathname();

  const tabs = [
    { href: patientPaths.view(id), label: t("tabs.overview"), show: true },
    { href: patientPaths.records(id), label: t("tabs.records"), show: canViewRecords },
    { href: patientPaths.edit(id), label: t("tabs.edit"), show: canEdit },
  ].filter((tab) => tab.show);
  const facts = [
    identifier,
    (GENDERS as readonly string[]).includes(gender) ? tg(gender as (typeof GENDERS)[number]) : "",
    birthDate ? t("born", { date: birthDate }) : "",
    phone,
  ].filter(Boolean);

  return (
    <header className="flex flex-col gap-4">
      <Link href={patientPaths.list} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline">
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
        {t("back")}
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{name}</h1>
        <Badge variant={active ? "default" : "secondary"}>{active ? tc("status.active") : tc("status.inactive")}</Badge>
        {deceased ? <Badge variant="outline">{tc("status.deceased")}</Badge> : null}
      </div>
      {facts.length > 0 ? <p className="text-sm text-muted-foreground">{facts.join(" · ")}</p> : null}
      <nav aria-label={t("tabs.label")} className="flex gap-1 border-b">
        {tabs.map((tab) => {
          const current = tab.href === patientPaths.view(id) ? pathname === tab.href : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={current ? "page" : undefined}
              className={cn("-mb-px border-b-2 px-3 py-2 text-sm transition-colors hover:text-foreground", current ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground")}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

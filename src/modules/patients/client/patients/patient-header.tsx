"use client";

import { useTranslations } from "next-intl";
import { ArrowLeftIcon } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { patientPathsIn, type PatientArea } from "../../entities/paths";
import { PatientIdentity, type PatientIdentityProps } from "./patient-identity";

/** Who the patient is, and the tabs of the patient's pages (the current one is marked). */
export function PatientHeader({
  id,
  canViewRecords,
  canEdit,
  area = "frontOffice",
  ...identity
}: PatientIdentityProps & {
  id: string;
  canViewRecords: boolean;
  canEdit: boolean;
  area?: PatientArea;
}) {
  const paths = patientPathsIn[area];
  const t = useTranslations("patients.patients.workspace");
  const pathname = usePathname();

  const tabs = [
    { href: paths.view(id), label: t("tabs.overview"), show: true },
    { href: paths.records(id), label: t("tabs.records"), show: canViewRecords },
    { href: paths.edit(id), label: t("tabs.edit"), show: canEdit },
  ].filter((tab) => tab.show);

  return (
    <header className="flex flex-col gap-4">
      <Link href={paths.list} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline">
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
        {t("back")}
      </Link>
      <PatientIdentity {...identity} />
      <nav aria-label={t("tabs.label")} className="flex gap-1 border-b">
        {tabs.map((tab) => {
          const current = tab.href === paths.view(id) ? pathname === tab.href : pathname.startsWith(tab.href);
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

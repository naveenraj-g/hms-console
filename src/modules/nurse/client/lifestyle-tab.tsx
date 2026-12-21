"use client";

import { PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { EntryActions } from "@/modules/shared/client/lifestyle/entry-actions";
import { LifestyleTable } from "@/modules/shared/client/lifestyle/lifestyle-table";
import { nursePaths } from "../entities/paths";
import type { Lifestyle } from "../entities/lifestyle";

/** The visit's lifestyle entries, newest first. Adding and changing one happen on their own pages; the list is always what the server read last. */
export function LifestyleTab({ appointmentId, lifestyle }: { appointmentId: string; lifestyle: Lifestyle }) {
  const t = useTranslations("nurse.lifestyle");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{lifestyle.locked ? t("locked") : t("intro")}</p>
        {lifestyle.locked ? null : (
          <Link href={nursePaths.addLifestyle(appointmentId)} className={cn(buttonVariants())}>
            <PlusIcon aria-hidden="true" />
            {t("add")}
          </Link>
        )}
      </div>

      {lifestyle.entries.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <LifestyleTable
          entries={lifestyle.entries}
          actions={(entry) => <EntryActions endpoint={`/api/nurse/lifestyle/${encodeURIComponent(appointmentId)}/${encodeURIComponent(entry.id)}`} entry={entry} editHref={lifestyle.locked ? undefined : nursePaths.editLifestyle(appointmentId, entry.id)} />}
        />
      )}
    </div>
  );
}

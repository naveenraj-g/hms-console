"use client";

import { PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { VitalsTable } from "@/modules/shared/client/vitals/vitals-table";
import { nursePaths } from "../entities/paths";
import type { Vitals } from "../entities/vitals";
import { ReadingActions } from "@/modules/shared/client/vitals/reading-actions";

/** The visit's readings, newest first. Adding and changing one happen on their own pages; the list is always what the server read last. */
export function VitalsTab({ appointmentId, vitals }: { appointmentId: string; vitals: Vitals }) {
  const t = useTranslations("nurse.vitals");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{vitals.locked ? t("locked") : t("intro")}</p>
        {vitals.locked ? null : (
          <Link href={nursePaths.addVitals(appointmentId)} className={cn(buttonVariants())}>
            <PlusIcon aria-hidden="true" />
            {t("add")}
          </Link>
        )}
      </div>

      {vitals.readings.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <VitalsTable
          readings={vitals.readings}
          actions={(reading) => <ReadingActions endpoint={`/api/nurse/vitals/${encodeURIComponent(appointmentId)}/${encodeURIComponent(reading.id)}`} reading={reading} editHref={vitals.locked ? undefined : nursePaths.editVitals(appointmentId, reading.id)} />}
        />
      )}
    </div>
  );
}

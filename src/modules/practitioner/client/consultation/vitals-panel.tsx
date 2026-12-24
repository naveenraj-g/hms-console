"use client";

import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { ReadingActions } from "@/modules/shared/client/vitals/reading-actions";
import { VitalsTable } from "@/modules/shared/client/vitals/vitals-table";
import { VitalsTiles } from "@/modules/shared/client/vitals/vitals-tiles";
import { latestReading, type Vitals, type VitalsReading } from "@/modules/shared/entities/vitals";

/**
 * What the nurse recorded for this visit, read only: the latest reading at a glance, the earlier ones below. `vitals` is
 * null when they could not be read (the note itself still works).
 */
export function VitalsPanel({ appointmentId, vitals }: { appointmentId: string; vitals: Vitals | null }) {
  const t = useTranslations("practitioner.consultation.vitals");
  const clock = useDateTime();

  if (vitals === null) return <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("unavailable")}</p>;
  const latest = latestReading(vitals);
  if (latest === null) {
    // Nothing yet at this visit: the last reading from an earlier visit, clearly marked as old (never shown as today's).
    if (vitals.lastVisit) {
      return (
        <div className="flex flex-col gap-3">
          <p role="note" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
            {t("fromEarlierVisit", { when: clock.dateTime(vitals.lastVisit.recordedAt) })}
          </p>
          <VitalsTiles reading={vitals.lastVisit} />
        </div>
      );
    }
    return <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("empty")}</p>;
  }

  const earlier = vitals.readings.slice(1);
  const actions = (reading: VitalsReading) => <ReadingActions endpoint={`/api/practitioner/vitals/${encodeURIComponent(appointmentId)}/${encodeURIComponent(reading.id)}`} reading={reading} />;
  return (
    <div className="flex flex-col gap-5">
      <VitalsTiles reading={latest} actions={actions(latest)} />
      {earlier.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">{t("earlier")}</h3>
          <VitalsTable readings={earlier} actions={actions} />
        </section>
      ) : null}
      <p className="text-xs text-muted-foreground">{t("readOnly")}</p>
    </div>
  );
}

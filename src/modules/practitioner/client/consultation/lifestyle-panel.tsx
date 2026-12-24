"use client";

import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { EntryActions } from "@/modules/shared/client/lifestyle/entry-actions";
import { LifestyleTable } from "@/modules/shared/client/lifestyle/lifestyle-table";
import type { Lifestyle, LifestyleEntry } from "@/modules/shared/entities/lifestyle";

/** What the nurse recorded about the patient's habits for this visit, read only, newest first. `lifestyle` is null when it could not be read (the note itself still works). */
export function LifestylePanel({ appointmentId, lifestyle }: { appointmentId: string; lifestyle: Lifestyle | null }) {
  const t = useTranslations("practitioner.consultation.lifestyle");
  const clock = useDateTime();

  if (lifestyle === null) return <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("unavailable")}</p>;
  if (lifestyle.entries.length === 0) {
    // Nothing yet at this visit: the last entry from an earlier visit, clearly marked as old.
    if (lifestyle.lastVisit) {
      return (
        <div className="flex flex-col gap-3">
          <p role="note" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
            {t("fromEarlierVisit", { when: clock.dateTime(lifestyle.lastVisit.recordedAt) })}
          </p>
          <LifestyleTable entries={[lifestyle.lastVisit]} />
        </div>
      );
    }
    return <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("empty")}</p>;
  }

  const actions = (entry: LifestyleEntry) => <EntryActions endpoint={`/api/practitioner/lifestyle/${encodeURIComponent(appointmentId)}/${encodeURIComponent(entry.id)}`} entry={entry} />;
  return (
    <div className="flex flex-col gap-3">
      <LifestyleTable entries={lifestyle.entries} actions={actions} />
      <p className="text-xs text-muted-foreground">{t("readOnly")}</p>
    </div>
  );
}

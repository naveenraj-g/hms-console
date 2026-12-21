"use client";

import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { ViewField, ViewGrid, ViewSection } from "@/modules/shared/client/quick-view";
import { LIFESTYLE_CHOICES, LIFESTYLE_NUMBERS, type LifestyleEntry } from "@/modules/shared/entities/lifestyle";
import { lifestyleChoiceLabel } from "./choice-label";

/** One entry, read only: when it was taken, who recorded it (name and references), and every habit. The "Details" tab of the quick view. */
export function EntryDetails({ entry }: { entry: LifestyleEntry }) {
  const t = useTranslations("lifestyle");
  const clock = useDateTime();

  return (
    <>
      <ViewSection title={t("view.sectionEntry")}>
        <ViewGrid>
          <ViewField label={t("columns.taken")}>{clock.dateTime(entry.recordedAt)}</ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("view.sectionTakenBy")}>
        {entry.takenBy ? (
          <ViewGrid>
            <ViewField label={t("view.name")}>{entry.takenBy.name || null}</ViewField>
            <ViewField label={t("view.references")}>
              <span className="flex flex-col font-mono text-xs">
                {entry.takenBy.references.map((reference) => (
                  <span key={reference}>{reference}</span>
                ))}
              </span>
            </ViewField>
          </ViewGrid>
        ) : (
          <p className="text-sm text-muted-foreground">{t("view.noPerformer")}</p>
        )}
      </ViewSection>
      <ViewSection title={t("view.sectionHabits")}>
        <ViewGrid>
          {LIFESTYLE_CHOICES.map((choice) => (
            <ViewField key={choice.name} label={t(`fields.${choice.name}`)}>
              {entry.values[choice.name] ? lifestyleChoiceLabel(t, entry.values[choice.name]) : null}
            </ViewField>
          ))}
          {LIFESTYLE_NUMBERS.map((field) => (
            <ViewField key={field.name} label={t(`fields.${field.name}`)}>
              {entry.values[field.name] ? `${entry.values[field.name]} ${field.unit}` : null}
            </ViewField>
          ))}
          <ViewField label={t("fields.comment")}>{entry.values.comment || null}</ViewField>
        </ViewGrid>
      </ViewSection>
    </>
  );
}

"use client";

import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { ViewField, ViewGrid, ViewSection } from "@/modules/shared/client/quick-view";
import { VITAL_CHOICES, VITAL_FIELDS, bodyMassIndex, type VitalsReading } from "@/modules/shared/entities/vitals";
import { choiceLabel } from "./choice-label";

/** One reading, read only: when it was taken, who took it (name and references), and every measurement with its unit. The "Details" tab of the quick view. */
export function ReadingDetails({ reading }: { reading: VitalsReading }) {
  const t = useTranslations("vitals");
  const clock = useDateTime();
  const bmi = bodyMassIndex(reading.values.weight, reading.values.height);

  return (
    <>
      <ViewSection title={t("view.sectionReading")}>
        <ViewGrid>
          <ViewField label={t("columns.taken")}>{clock.dateTime(reading.recordedAt)}</ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("view.sectionTakenBy")}>
        {reading.takenBy ? (
          <ViewGrid>
            <ViewField label={t("view.name")}>{reading.takenBy.name || null}</ViewField>
            <ViewField label={t("view.references")}>
              <span className="flex flex-col font-mono text-xs">
                {reading.takenBy.references.map((reference) => (
                  <span key={reference}>{reference}</span>
                ))}
              </span>
            </ViewField>
          </ViewGrid>
        ) : (
          <p className="text-sm text-muted-foreground">{t("view.noPerformer")}</p>
        )}
      </ViewSection>
      <ViewSection title={t("view.sectionMeasurements")}>
        <ViewGrid>
          {VITAL_FIELDS.map((field) => (
            <ViewField key={field.name} label={t(`fields.${field.name}`)}>
              {reading.values[field.name] ? `${reading.values[field.name]} ${field.unit}` : null}
            </ViewField>
          ))}
          <ViewField label={t("bmi")}>{bmi}</ViewField>
          {VITAL_CHOICES.map((choice) => (
            <ViewField key={choice.name} label={t(`fields.${choice.name}`)}>
              {reading.values[choice.name] ? choiceLabel(t, reading.values[choice.name]) : null}
            </ViewField>
          ))}
          <ViewField label={t("fields.comment")}>{reading.values.comment || null}</ViewField>
        </ViewGrid>
      </ViewSection>
    </>
  );
}

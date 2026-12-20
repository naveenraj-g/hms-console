"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { choiceLabel } from "./choice-label";
import { VITAL_CHOICES, VITAL_FIELDS, bodyMassIndex, type VitalName, type VitalsReading } from "@/modules/shared/entities/vitals";

const unitOf = (name: VitalName) => VITAL_FIELDS.find((field) => field.name === name)!.unit;

/** What a tile shows: the label key, the value and its unit. Only what was measured gets a tile. */
type TileId = "bloodPressure" | "bmi" | Exclude<VitalName, "systolic" | "diastolic"> | (typeof VITAL_CHOICES)[number]["name"];

function tilesOf(reading: VitalsReading) {
  const { values } = reading;
  const bmi = bodyMassIndex(values.weight, values.height);
  const tiles: { id: TileId; value: string; unit: string; choice?: boolean }[] = [
    { id: "bloodPressure", value: values.systolic && values.diastolic ? `${values.systolic}/${values.diastolic}` : "", unit: unitOf("systolic") },
    { id: "pulse", value: values.pulse, unit: unitOf("pulse") },
    { id: "temperature", value: values.temperature, unit: unitOf("temperature") },
    { id: "spo2", value: values.spo2, unit: unitOf("spo2") },
    { id: "respiratoryRate", value: values.respiratoryRate, unit: unitOf("respiratoryRate") },
    { id: "weight", value: values.weight, unit: unitOf("weight") },
    { id: "height", value: values.height, unit: unitOf("height") },
    { id: "bmi", value: bmi ?? "", unit: "" },
    { id: "bloodSugarFasting", value: values.bloodSugarFasting, unit: unitOf("bloodSugarFasting") },
    { id: "bloodSugarRandom", value: values.bloodSugarRandom, unit: unitOf("bloodSugarRandom") },
    { id: "painScore", value: values.painScore, unit: unitOf("painScore") },
    { id: "hipToWaist", value: values.hipToWaist, unit: "" },
    { id: "neckCircumference", value: values.neckCircumference, unit: unitOf("neckCircumference") },
    { id: "oxygenSupport", value: values.oxygenSupport, unit: "", choice: true },
    { id: "capillaryRefill", value: values.capillaryRefill, unit: "", choice: true },
  ];
  return tiles.filter((tile) => tile.value !== "");
}

/** The latest reading at a glance: one large number per measurement, and when it was taken. */
export function VitalsTiles({ reading, actions }: { reading: VitalsReading; actions?: ReactNode }) {
  const t = useTranslations("vitals");
  const clock = useDateTime();

  return (
    <section className="flex flex-col gap-2" aria-label={t("takenAt", { time: clock.dateTime(reading.recordedAt) })}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{t("takenAt", { time: clock.dateTime(reading.recordedAt) })}</p>
        {actions}
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {tilesOf(reading).map((tile) => (
          <div key={tile.id} className="rounded-lg border bg-card px-3 py-2">
            <dt className="text-xs text-muted-foreground">{t(`tiles.${tile.id}`)}</dt>
            <dd className="flex items-baseline gap-1">
              <span className={tile.choice ? "text-base font-semibold" : "text-2xl font-semibold tabular-nums"}>{tile.choice ? choiceLabel(t, tile.value) : tile.value}</span>
              {tile.unit ? <span className="text-xs text-muted-foreground">{tile.unit}</span> : null}
            </dd>
          </div>
        ))}
      </dl>
      {reading.values.comment ? <p className="text-sm">{reading.values.comment}</p> : null}
    </section>
  );
}

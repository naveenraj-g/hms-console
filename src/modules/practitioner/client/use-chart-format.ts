"use client";

import { useFormatter, useTranslations } from "next-intl";
import { CLINIC_TIME_ZONE } from "@/modules/shared/entities/clinic-time";
import type { ChartPatient } from "../entities/chart";
import type { Observation } from "../entities/fhir";
import { kindOf, type HabitAnswer, type HabitKey, type Presence } from "../entities/chart";

/** How the doctor's screens write times, patients and vital signs. */
export function useChartFormat() {
  const format = useFormatter();
  const t = useTranslations("practitioner.chart");

  const vitalName = (observation: Observation) => t(`vitals.${(observation.code.text ?? "pulse") as "pulse"}`);
  const vitalValue = (observation: Observation) =>
    observation.component
      ? `${observation.component.map((part) => part.valueQuantity.value).join("/")} ${observation.component[0].valueQuantity.unit}`
      : `${observation.valueQuantity?.value ?? ""} ${observation.valueQuantity?.unit ?? ""}`;

  /** "Name: value" for any observation: a vital sign, an examination finding or a habit. */
  const observation = (item: Observation) => {
    const kind = kindOf(item);
    if (kind === "exam") return `${item.code.text}: ${t(`findings.${item.valueCodeableConcept?.text as Presence}`)}`;
    if (kind === "social-history") return `${t(`habits.${item.code.text as HabitKey}`)}: ${t(`habits.answers.${item.valueCodeableConcept?.text as HabitAnswer}`)}`;
    return `${vitalName(item)}: ${vitalValue(item)}`;
  };

  return {
    observation,
    time: (instant: string) => format.dateTime(new Date(instant), { hour: "numeric", minute: "2-digit", timeZone: CLINIC_TIME_ZONE }),
    dateTime: (instant: string) => format.dateTime(new Date(instant), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: CLINIC_TIME_ZONE }),
    patient: (patient: ChartPatient) => t("ageSex", { age: patient.age, gender: t(`gender.${patient.gender}`) }),
  };
}

"use client";

import { humanizeCode } from "@/modules/shared/entities/humanize";
import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import type { ChartPatient } from "../entities/chart";
import type { Observation } from "../entities/fhir";
import { kindOf, type HabitAnswer, type HabitKey, type Presence } from "../entities/chart";

/** How the doctor's screens write times, patients and vital signs. */
export function useChartFormat() {
  const clock = useDateTime();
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
    time: (instant: string) => clock.time(instant),
    dateTime: (instant: string) => clock.shortDateTime(instant),
    patient: (patient: ChartPatient) => {
      const gender = humanizeCode(patient.gender);
      return patient.age === undefined ? gender : t("ageSex", { age: patient.age, gender });
    },
  };
}

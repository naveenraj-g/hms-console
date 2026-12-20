"use client";

import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { VITAL_FIELDS, type VitalsReading } from "@/modules/shared/entities/vitals";

const unitOf = (name: string) => VITAL_FIELDS.find((field) => field.name === name)?.unit ?? "";

/** One line with what was measured in a reading, for a header: "BP 120/80 · Pulse 88 · Temp 99.1 °F". */
export function VitalsSummary({ reading, className }: { reading: VitalsReading; className?: string }) {
  const t = useTranslations("vitals.columns");
  const clock = useDateTime();
  const { values } = reading;
  const parts = [
    values.systolic && values.diastolic ? `${t("bloodPressure")} ${values.systolic}/${values.diastolic}` : "",
    values.pulse ? `${t("pulse")} ${values.pulse}` : "",
    values.temperature ? `${t("temperature")} ${values.temperature} ${unitOf("temperature")}` : "",
    values.spo2 ? `${t("spo2")} ${values.spo2}${unitOf("spo2")}` : "",
    values.respiratoryRate ? `${t("respiratoryRate")} ${values.respiratoryRate}` : "",
  ].filter(Boolean);
  if (parts.length === 0) return null;
  return (
    <p className={className}>
      {parts.join(" · ")}
      <span className="font-normal text-muted-foreground"> · {clock.dateTime(reading.recordedAt)}</span>
    </p>
  );
}

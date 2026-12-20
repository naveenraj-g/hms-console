"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { VITAL_FIELDS, bodyMassIndex, type VitalName, type VitalsReading } from "@/modules/shared/entities/vitals";

type ColumnId = "temperature" | "pulse" | "respiratoryRate" | "spo2" | "weight" | "height" | "bloodPressure" | "bmi";

const unitOf = (name: VitalName) => VITAL_FIELDS.find((field) => field.name === name)!.unit;
/** The columns in reading order: blood pressure (one column for both values) sits after SpO₂. */
const COLUMNS: { id: ColumnId; unit: string }[] = [
  { id: "temperature", unit: unitOf("temperature") },
  { id: "pulse", unit: unitOf("pulse") },
  { id: "respiratoryRate", unit: unitOf("respiratoryRate") },
  { id: "spo2", unit: unitOf("spo2") },
  { id: "bloodPressure", unit: unitOf("systolic") },
  { id: "weight", unit: unitOf("weight") },
  { id: "height", unit: unitOf("height") },
  { id: "bmi", unit: "" },
];

function valueOf(reading: VitalsReading, id: ColumnId): string {
  if (id === "bloodPressure") return reading.values.systolic && reading.values.diastolic ? `${reading.values.systolic}/${reading.values.diastolic}` : "";
  if (id === "bmi") return bodyMassIndex(reading.values.weight, reading.values.height) ?? "";
  return reading.values[id];
}

/** Every reading, as the rows it is given (newest first). `actions` puts a button or two at the end of each row. */
export function VitalsTable({ readings, actions }: { readings: VitalsReading[]; actions?: (reading: VitalsReading) => ReactNode }) {
  const t = useTranslations("vitals.columns");
  const clock = useDateTime();

  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="whitespace-nowrap">{t("taken")}</TableHead>
            {COLUMNS.map((column) => (
              <TableHead key={column.id} className="whitespace-nowrap">
                {t(column.id)} {column.unit ? <span className="font-normal text-muted-foreground">{column.unit}</span> : null}
              </TableHead>
            ))}
            {actions ? (
              <TableHead className="w-0">
                <span className="sr-only">{t("actions")}</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {readings.map((reading) => (
            <TableRow key={reading.id}>
              <TableCell className="whitespace-nowrap tabular-nums">{clock.dateTime(reading.recordedAt)}</TableCell>
              {COLUMNS.map((column) => {
                const value = valueOf(reading, column.id);
                return (
                  <TableCell key={column.id} className="whitespace-nowrap tabular-nums">
                    {value === "" ? <span className="text-muted-foreground">-</span> : value}
                  </TableCell>
                );
              })}
              {actions ? <TableCell>{actions(reading)}</TableCell> : null}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

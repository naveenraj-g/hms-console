"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { LIFESTYLE_NUMBERS, type LifestyleChoiceName, type LifestyleEntry, type LifestyleNumberName } from "@/modules/shared/entities/lifestyle";
import { lifestyleChoiceLabel } from "./choice-label";

type ColumnId = Extract<LifestyleChoiceName, "smoking" | "alcohol" | "diet" | "activity"> | Extract<LifestyleNumberName, "sleepHours">;

const COLUMNS: { id: ColumnId; choice: boolean }[] = [
  { id: "smoking", choice: true },
  { id: "alcohol", choice: true },
  { id: "diet", choice: true },
  { id: "activity", choice: true },
  { id: "sleepHours", choice: false },
];
const unitOf = (name: LifestyleNumberName) => LIFESTYLE_NUMBERS.find((field) => field.name === name)!.unit;

/** Every entry, as the rows it is given (newest first); the rest of each entry is in its quick view. `actions` puts a button at the end of each row. */
export function LifestyleTable({ entries, actions }: { entries: LifestyleEntry[]; actions?: (entry: LifestyleEntry) => ReactNode }) {
  const t = useTranslations("lifestyle");
  const clock = useDateTime();

  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="whitespace-nowrap">{t("columns.taken")}</TableHead>
            {COLUMNS.map((column) => (
              <TableHead key={column.id} className="whitespace-nowrap">
                {t(`fields.${column.id}`)} {column.choice ? null : <span className="font-normal text-muted-foreground">{unitOf(column.id as LifestyleNumberName)}</span>}
              </TableHead>
            ))}
            {actions ? (
              <TableHead className="w-0">
                <span className="sr-only">{t("columns.actions")}</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => (
            <TableRow key={entry.id}>
              <TableCell className="whitespace-nowrap tabular-nums">{clock.dateTime(entry.recordedAt)}</TableCell>
              {COLUMNS.map((column) => {
                const value = entry.values[column.id];
                return (
                  <TableCell key={column.id} className="whitespace-nowrap tabular-nums">
                    {value === "" ? <span className="text-muted-foreground">-</span> : column.choice ? lifestyleChoiceLabel(t, value) : value}
                  </TableCell>
                );
              })}
              {actions ? <TableCell>{actions(entry)}</TableCell> : null}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
